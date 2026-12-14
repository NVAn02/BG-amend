import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);

const MANIFEST_FILENAME = 'jira-sync-manifest.json';
const PART_HEADING_RE = /^\[PART\s+(\d+)\/(\d+)\]\s*(.*)$/;

const EXT_LANG_MAP = {
  '.js': 'javascript',
  '.mjs': 'javascript',
  '.cjs': 'javascript',
  '.jsx': 'jsx',
  '.ts': 'typescript',
  '.tsx': 'tsx',
  '.json': 'json',
  '.css': 'css',
  '.scss': 'scss',
  '.html': 'html',
  '.md': 'markdown',
  '.yml': 'yaml',
  '.yaml': 'yaml',
  '.sh': 'bash',
  '.ps1': 'powershell',
  '.py': 'python',
  '.sql': 'sql',
  '.xml': 'xml',
  '.svg': 'xml',
  '.txt': 'text',
  '.env': 'text',
  '.gitignore': 'text',
};

/**
 * Find the repository root containing .jira-sync.json or .git, falling back to cwd.
 */
export async function findRepoRoot(startDir = process.cwd()) {
  let dir = path.resolve(startDir);
  while (true) {
    try {
      await fs.access(path.join(dir, '.jira-sync.json'));
      return dir;
    } catch {
      // continue upward
    }
    try {
      await fs.access(path.join(dir, '.git'));
      return dir;
    } catch {
      // continue upward
    }
    const parent = path.dirname(dir);
    if (parent === dir) {
      return path.resolve(startDir);
    }
    dir = parent;
  }
}

/**
 * Parse a dotenv file into key-value pairs without mutating process.env.
 */
export function parseDotEnv(content) {
  const result = {};
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eqIdx = line.indexOf('=');
    if (eqIdx <= 0) continue;
    const key = line.slice(0, eqIdx).trim();
    let val = line.slice(eqIdx + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    result[key] = val;
  }
  return result;
}

/**
 * Load .env.jira.local, process.env overrides, and .jira-sync.json configuration.
 */
export async function loadJiraConfig(rootDir, { requireProject = true } = {}) {
  const envPath = path.join(rootDir, '.env.jira.local');
  let fileEnv = {};
  try {
    const raw = await fs.readFile(envPath, 'utf8');
    fileEnv = parseDotEnv(raw);
  } catch {
    // Optional if env vars are supplied externally
  }

  const getEnv = (key) => (process.env[key] || fileEnv[key] || '').trim();
  const baseUrl = getEnv('JIRA_BASE_URL').replace(/\/+$/, '');
  const email = getEnv('JIRA_EMAIL');
  const projectKey = getEnv('JIRA_PROJECT_KEY').toUpperCase();
  const apiToken = getEnv('JIRA_API_TOKEN');

  const missing = [];
  if (!baseUrl) missing.push('JIRA_BASE_URL');
  if (!email) missing.push('JIRA_EMAIL');
  if (!apiToken) missing.push('JIRA_API_TOKEN');
  if (requireProject && !projectKey) missing.push('JIRA_PROJECT_KEY');

  if (missing.length > 0) {
    throw new Error(
      `Missing Jira configuration in .env.jira.local or environment: ${missing.join(', ')}. ` +
        `Please fill .env.jira.local (copy from .env.jira.example if needed).`
    );
  }

  let syncConfig = {
    version: 1,
    repoName: path.basename(rootDir),
    labels: {
      root: 'code-sync',
      manifest: 'code-sync-manifest',
      module: 'code-sync-module',
      file: 'code-sync-file',
      commit: 'code-sync-commit',
    },
    issueTypes: {
      manifest: 'Task',
      module: 'Epic',
      file: 'Task',
      commit: 'Task',
    },
    limits: {
      maxInlineChars: 22000,
      chunkChars: 20000,
      maxFileBytes: 2097152,
    },
    attachMode: 'auto',
    include: ['**/*'],
    exclude: ['.git/**', 'node_modules/**', 'dist/**'],
    moduleRules: [],
  };

  const configPath = path.join(rootDir, '.jira-sync.json');
  try {
    const rawCfg = await fs.readFile(configPath, 'utf8');
    const parsed = JSON.parse(rawCfg);
    syncConfig = {
      ...syncConfig,
      ...parsed,
      labels: { ...syncConfig.labels, ...(parsed.labels || {}) },
      issueTypes: { ...syncConfig.issueTypes, ...(parsed.issueTypes || {}) },
      limits: { ...syncConfig.limits, ...(parsed.limits || {}) },
    };
  } catch {
    // Use defaults if .jira-sync.json does not exist yet
  }

  return {
    rootDir,
    credentials: { baseUrl, email, projectKey, apiToken },
    syncConfig,
  };
}

/**
 * Normalize a relative path to POSIX forward slashes.
 */
export function toPosixPath(relPath) {
  return relPath.replace(/\\/g, '/').replace(/^\.\//, '');
}

/**
 * Sanitize a string into a valid Jira label (alphanumeric, hyphen, underscore).
 */
export function toJiraLabel(value) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 200);
}

/**
 * Resolve module name and Jira-safe module label from a relative file path.
 */
export function resolveModule(relPath, syncConfig) {
  const posix = toPosixPath(relPath);
  for (const rule of syncConfig.moduleRules || []) {
    const re = new RegExp(rule.pattern);
    const match = posix.match(re);
    if (match) {
      let moduleName = rule.module;
      for (let i = 1; i < match.length; i += 1) {
        moduleName = moduleName.replace(new RegExp(`\\$${i}`, 'g'), match[i]);
      }
      return {
        moduleName,
        moduleSlug: `mod-${toJiraLabel(moduleName)}`,
      };
    }
  }
  const dir = path.posix.dirname(posix);
  const moduleName = dir === '.' ? 'root' : dir;
  return {
    moduleName,
    moduleSlug: `mod-${toJiraLabel(moduleName)}`,
  };
}

/**
 * Detect language identifier for Jira ADF codeBlock syntax highlighting.
 */
export function languageFromPath(relPath) {
  const base = path.posix.basename(toPosixPath(relPath)).toLowerCase();
  if (base === 'dockerfile') return 'bash';
  const ext = path.posix.extname(base);
  return EXT_LANG_MAP[ext] || 'text';
}

/**
 * Compute SHA-256 hex digest of a Buffer or string.
 */
export function sha256(input) {
  return crypto.createHash('sha256').update(input).digest('hex');
}

/**
 * Heuristic binary detection: checks for NUL bytes in the first 8KB.
 */
export function isBinaryBuffer(buf) {
  const len = Math.min(buf.length, 8192);
  for (let i = 0; i < len; i += 1) {
    if (buf[i] === 0) return true;
  }
  return false;
}

/**
 * Normalize line endings to LF for consistent cross-platform text hashing.
 */
export function normalizeLf(text) {
  return text.replace(/\r\n/g, '\n');
}

/**
 * Detect whether text primarily uses CRLF or LF.
 */
export function detectEol(text) {
  return text.includes('\r\n') ? 'crlf' : 'lf';
}

/**
 * Restore target EOL style onto LF-normalized text.
 */
export function applyEol(text, eol) {
  const lf = normalizeLf(text);
  return eol === 'crlf' ? lf.replace(/\n/g, '\r\n') : lf;
}

/**
 * Convert a simple glob pattern (supporting **, *, ?) into a RegExp.
 */
export function globToRegExp(glob) {
  const norm = toPosixPath(glob);
  let out = '^';
  let i = 0;
  while (i < norm.length) {
    const ch = norm[i];
    if (ch === '*') {
      if (norm[i + 1] === '*') {
        if (norm[i + 2] === '/') {
          out += '(?:.*/)?';
          i += 3;
          continue;
        }
        out += '.*';
        i += 2;
        continue;
      }
      out += '[^/]*';
      i += 1;
    } else if (ch === '?') {
      out += '[^/]';
      i += 1;
    } else if ('\\^$.|+()[]{}'.includes(ch)) {
      out += `\\${ch}`;
      i += 1;
    } else {
      out += ch;
      i += 1;
    }
  }
  out += '$';
  return new RegExp(out);
}

/**
 * Check whether a relative POSIX path matches include/exclude glob lists.
 */
export function isPathTracked(relPath, syncConfig) {
  const posix = toPosixPath(relPath);
  const excludes = (syncConfig.exclude || []).map(globToRegExp);
  if (excludes.some((re) => re.test(posix))) return false;
  const includes = syncConfig.include || ['**/*'];
  return includes.map(globToRegExp).some((re) => re.test(posix));
}

/**
 * Recursively list all tracked files in the workspace.
 */
export async function walkTrackedFiles(rootDir, syncConfig) {
  const files = [];
  const skipDirs = new Set(['.git', 'node_modules', 'dist', 'dist-embed', 'coverage', '.jira-sync-backup']);

  async function walk(currentDir) {
    const entries = await fs.readdir(currentDir, { withFileTypes: true });
    for (const entry of entries) {
      const fullPath = path.join(currentDir, entry.name);
      const relPath = toPosixPath(path.relative(rootDir, fullPath));
      if (entry.isDirectory()) {
        if (skipDirs.has(entry.name)) continue;
        await walk(fullPath);
      } else if (entry.isFile()) {
        if (isPathTracked(relPath, syncConfig)) {
          files.push(relPath);
        }
      }
    }
  }

  await walk(rootDir);
  files.sort();
  return files;
}

/**
 * Get changed/untracked/deleted paths from git status --porcelain.
 */
export async function getGitChangedPaths(rootDir, syncConfig) {
  const { stdout } = await execFileAsync('git', ['status', '--porcelain', '-uall'], {
    cwd: rootDir,
    maxBuffer: 10 * 1024 * 1024,
  });

  const changed = [];
  const deleted = [];

  for (const rawLine of stdout.split(/\r?\n/)) {
    if (!rawLine) continue;
    const status = rawLine.slice(0, 2);
    let filePart = rawLine.slice(3).trim();
    if (filePart.startsWith('"') && filePart.endsWith('"')) {
      filePart = filePart.slice(1, -1);
    }
    if (filePart.includes(' -> ')) {
      const [oldPath, newPath] = filePart.split(' -> ');
      const oldPosix = toPosixPath(oldPath);
      if (isPathTracked(oldPosix, syncConfig)) deleted.push(oldPosix);
      filePart = newPath;
    }
    const posix = toPosixPath(filePart);
    if (!isPathTracked(posix, syncConfig)) continue;
    if (status.includes('D')) {
      deleted.push(posix);
    } else {
      changed.push(posix);
    }
  }

  return {
    changed: Array.from(new Set(changed)).sort(),
    deleted: Array.from(new Set(deleted)).sort(),
  };
}

/**
 * Split text into line-safe chunks not exceeding maxChars each.
 */
export function splitTextChunks(text, maxChars) {
  if (text.length <= maxChars) return [text];
  const lines = text.split('\n');
  const chunks = [];
  let current = '';

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    const addition = i === 0 || current.length === 0 ? line : `\n${line}`;
    if (current.length + addition.length <= maxChars) {
      current += addition;
    } else {
      if (current.length > 0) {
        chunks.push(current);
        current = '';
      }
      if (line.length > maxChars) {
        for (let offset = 0; offset < line.length; offset += maxChars) {
          chunks.push(line.slice(offset, offset + maxChars));
        }
      } else {
        current = line;
      }
    }
  }

  if (current.length > 0) {
    chunks.push(current);
  }
  return chunks;
}

function adfText(text, marks) {
  const node = { type: 'text', text: String(text) };
  if (marks && marks.length > 0) node.marks = marks;
  return node;
}

function adfLink(text, href) {
  return adfText(text, [
    { type: 'link', attrs: { href } },
    { type: 'strong' },
  ]);
}

function issueBrowseNode(issueKey, baseUrl, displayText = issueKey) {
  if (baseUrl && issueKey) {
    const cleanBase = baseUrl.replace(/\/+$/, '');
    return adfLink(displayText, `${cleanBase}/browse/${issueKey}`);
  }
  return adfText(displayText, [{ type: 'strong' }]);
}

function adfParagraph(...nodes) {
  return {
    type: 'paragraph',
    content: nodes.map((n) => (typeof n === 'string' ? adfText(n) : n)),
  };
}

function adfHeading(level, text) {
  return {
    type: 'heading',
    attrs: { level },
    content: [adfText(text)],
  };
}

function adfPanel(panelType, paragraphs) {
  return {
    type: 'panel',
    attrs: { panelType },
    content: paragraphs,
  };
}

function adfCodeBlock(language, code) {
  return {
    type: 'codeBlock',
    attrs: { language: language || 'text' },
    content: [adfText(code)],
  };
}

function adfBulletList(items) {
  return {
    type: 'bulletList',
    content: items.map((item) => ({
      type: 'listItem',
      content: [Array.isArray(item) ? adfParagraph(...item) : adfParagraph(item)],
    })),
  };
}

function adfDoc(content) {
  return {
    type: 'doc',
    version: 1,
    content,
  };
}

/**
 * Build ADF Description for a [FILE] Jira task.
 */
export function buildFileAdf({
  relPath,
  moduleName,
  sha256Hex,
  lfSha256Hex,
  eol,
  encoding,
  size,
  lines,
  updatedAt,
  commitMessage,
  content,
  language,
  storageMode,
  chunkCount,
}) {
  const metaLines = [
    adfParagraph(adfText('Path: ', [{ type: 'strong' }]), adfText(relPath, [{ type: 'code' }])),
    adfParagraph(adfText('Module: ', [{ type: 'strong' }]), adfText(moduleName)),
    adfParagraph(adfText('SHA256: ', [{ type: 'strong' }]), adfText(sha256Hex, [{ type: 'code' }])),
    adfParagraph(adfText('LF-SHA256: ', [{ type: 'strong' }]), adfText(lfSha256Hex, [{ type: 'code' }])),
    adfParagraph(
      adfText('EOL: ', [{ type: 'strong' }]),
      adfText(eol),
      adfText(' | '),
      adfText('Encoding: ', [{ type: 'strong' }]),
      adfText(encoding),
      adfText(' | '),
      adfText('Storage: ', [{ type: 'strong' }]),
      adfText(storageMode)
    ),
    adfParagraph(
      adfText('Size: ', [{ type: 'strong' }]),
      adfText(`${size} bytes (${lines} lines)`),
      adfText(' | '),
      adfText('Updated: ', [{ type: 'strong' }]),
      adfText(updatedAt)
    ),
    adfParagraph(adfText('Last Commit: ', [{ type: 'strong' }]), adfText(commitMessage || 'sync')),
  ];

  const blocks = [adfPanel(storageMode === 'inline' ? 'info' : 'warning', metaLines)];

  if (storageMode === 'inline') {
    blocks.push(adfCodeBlock(language, content));
  } else if (storageMode === 'chunked') {
    blocks.push(
      adfParagraph(
        `File exceeds inline Jira Description limit and is split into ${chunkCount} comment part(s) [PART 1/${chunkCount}]..[PART ${chunkCount}/${chunkCount}] and attached as a file.`
      )
    );
  } else {
    blocks.push(
      adfParagraph('Binary or large file is stored in Attachments on this Jira issue.')
    );
  }

  return adfDoc(blocks);
}

/**
 * Build ADF comment for a multi-part file chunk.
 */
export function buildChunkCommentAdf({ relPath, partIndex, totalParts, sha256Hex, content, language }) {
  return adfDoc([
    adfHeading(4, `[PART ${partIndex}/${totalParts}] ${relPath}`),
    adfParagraph(adfText('SHA256: ', [{ type: 'strong' }]), adfText(sha256Hex, [{ type: 'code' }])),
    adfCodeBlock(language, content),
  ]);
}

/**
 * Build ADF Description for a [MODULE] Epic/Task.
 */
export function buildModuleAdf({ moduleName, repoName, fileKeys, baseUrl = '' }) {
  const listItems = fileKeys.map((item) => [
    issueBrowseNode(item.key, baseUrl),
    adfText(` — ${item.path}`),
  ]);
  const content = [
    adfPanel('note', [
      adfParagraph(adfText('Repository: ', [{ type: 'strong' }]), adfText(repoName)),
      adfParagraph(adfText('Module: ', [{ type: 'strong' }]), adfText(moduleName, [{ type: 'code' }])),
      adfParagraph(adfText('Tracked Files: ', [{ type: 'strong' }]), adfText(String(fileKeys.length))),
    ]),
  ];
  if (listItems.length > 0) {
    content.push(adfHeading(3, 'Files in this module'));
    content.push(adfBulletList(listItems));
  }
  return adfDoc(content);
}

/**
 * Build ADF Description for a [COMMIT] task linking all changed files.
 */
export function buildCommitAdf({
  message,
  timestamp,
  branch,
  added,
  modified,
  deleted,
  fileIssueMap,
  baseUrl = '',
}) {
  const content = [
    adfPanel('success', [
      adfParagraph(adfText('Commit Message: ', [{ type: 'strong' }]), adfText(message)),
      adfParagraph(
        adfText('Timestamp: ', [{ type: 'strong' }]),
        adfText(timestamp),
        adfText(' | '),
        adfText('Branch: ', [{ type: 'strong' }]),
        adfText(branch || 'local')
      ),
      adfParagraph(
        adfText('Summary: ', [{ type: 'strong' }]),
        adfText(`${added.length} added, ${modified.length} modified, ${deleted.length} deleted`)
      ),
    ]),
  ];

  const appendSection = (title, paths) => {
    if (paths.length === 0) return;
    content.push(adfHeading(3, title));
    content.push(
      adfBulletList(
        paths.map((p) => {
          const entry = fileIssueMap[p];
          if (entry?.issueKey) {
            return [
              adfText('['),
              issueBrowseNode(entry.issueKey, baseUrl),
              adfText('] '),
              adfText(p, [{ type: 'code' }]),
            ];
          }
          return [adfText(p, [{ type: 'code' }])];
        })
      )
    );
  };

  appendSection('Added Files', added);
  appendSection('Modified Files', modified);
  appendSection('Deleted Files', deleted);

  return adfDoc(content);
}

/**
 * Build ADF Description for the [MANIFEST] root index task.
 */
export function buildManifestAdf({
  repoName,
  manifest,
  baseUrl = '',
  projectKey = '',
  commitLabel = 'code-sync-commit',
}) {
  const fileEntries = Object.entries(manifest.files || {}).sort(([a], [b]) => a.localeCompare(b));
  const moduleCount = Object.keys(manifest.modules || {}).length;
  const recentCommits = (manifest.commits || []).slice(-10).reverse();

  const panelLines = [
    adfParagraph(adfText('Repository: ', [{ type: 'strong' }]), adfText(repoName)),
    adfParagraph(
      adfText('Modules: ', [{ type: 'strong' }]),
      adfText(String(moduleCount)),
      adfText(' | '),
      adfText('Tracked Files: ', [{ type: 'strong' }]),
      adfText(String(fileEntries.length))
    ),
    adfParagraph(
      adfText('Updated: ', [{ type: 'strong' }]),
      adfText(manifest.updatedAt || new Date().toISOString())
    ),
    adfParagraph(
      'Machine-readable index is attached as ',
      adfText(MANIFEST_FILENAME, [{ type: 'code' }]),
      '.'
    ),
  ];

  if (baseUrl && projectKey) {
    const cleanBase = baseUrl.replace(/\/+$/, '');
    const pendingJql = `project = ${projectKey} AND labels = ${commitLabel} AND status != Done ORDER BY created DESC`;
    const allJql = `project = ${projectKey} AND labels = ${commitLabel} ORDER BY created DESC`;
    panelLines.push(
      adfParagraph(
        adfText('Quick Filters: ', [{ type: 'strong' }]),
        adfLink('Pending Commits (Not Done)', `${cleanBase}/issues/?jql=${encodeURIComponent(pendingJql)}`),
        adfText(' | '),
        adfLink('All Commits (Newest First)', `${cleanBase}/issues/?jql=${encodeURIComponent(allJql)}`)
      )
    );
  }

  const content = [adfPanel('info', panelLines)];

  if (recentCommits.length > 0) {
    content.push(adfHeading(3, 'Recent Commits (Newest First)'));
    content.push(
      adfBulletList(
        recentCommits.map((c) => [
          c.issueKey ? issueBrowseNode(c.issueKey, baseUrl) : adfText('COMMIT', [{ type: 'strong' }]),
          adfText(` | ${c.timestamp} | ${c.message} (${c.changedCount} files)`),
        ])
      )
    );
  }

  return adfDoc(content);
}

/**
 * Extract plain text recursively from an ADF node.
 */
export function adfNodeToText(node) {
  if (!node) return '';
  if (node.type === 'text') return node.text || '';
  if (node.type === 'hardBreak') return '\n';
  if (!Array.isArray(node.content)) return '';
  return node.content.map(adfNodeToText).join('');
}

/**
 * Extract metadata key-values and codeBlock texts from a Jira ADF document.
 */
export function parseFileAdf(adfDocNode) {
  const meta = {};
  const codeBlocks = [];
  const headings = [];

  function walk(node) {
    if (!node || typeof node !== 'object') return;
    if (node.type === 'codeBlock') {
      codeBlocks.push({
        language: node.attrs?.language || 'text',
        code: adfNodeToText(node),
      });
      return;
    }
    if (node.type === 'heading') {
      headings.push(adfNodeToText(node).trim());
    }
    if (node.type === 'paragraph') {
      const line = adfNodeToText(node);
      for (const segment of line.split(' | ')) {
        const idx = segment.indexOf(':');
        if (idx > 0) {
          const k = segment.slice(0, idx).trim();
          const v = segment.slice(idx + 1).trim();
          if (k) meta[k] = v;
        }
      }
    }
    if (Array.isArray(node.content)) {
      for (const child of node.content) {
        walk(child);
      }
    }
  }

  walk(adfDocNode);
  return { meta, codeBlocks, headings };
}

/**
 * Extract reassembled file content from multi-part [PART i/N] comments.
 */
export function extractChunkedComments(comments) {
  const parts = [];
  for (const comment of comments || []) {
    const parsed = parseFileAdf(comment.body);
    let partMeta = null;
    for (const h of parsed.headings) {
      const m = h.match(PART_HEADING_RE);
      if (m) {
        partMeta = {
          index: Number(m[1]),
          total: Number(m[2]),
          updated: comment.updated || comment.created || '',
        };
        break;
      }
    }
    if (partMeta && parsed.codeBlocks.length > 0) {
      parts.push({
        ...partMeta,
        code: parsed.codeBlocks[0].code,
      });
    }
  }

  if (parts.length === 0) return null;
  parts.sort((a, b) => a.index - b.index);
  const expectedTotal = parts[0].total;
  if (parts.length !== expectedTotal) {
    throw new Error(
      `Incomplete chunked comments: expected ${expectedTotal} parts, found ${parts.length}.`
    );
  }
  for (let i = 0; i < parts.length; i += 1) {
    if (parts[i].index !== i + 1) {
      throw new Error(`Missing chunk part ${i + 1}/${expectedTotal}.`);
    }
  }

  const latestUpdated = parts.reduce(
    (max, p) => (p.updated > max ? p.updated : max),
    ''
  );
  return {
    text: parts.map((p) => p.code).join('\n'),
    updatedAt: latestUpdated,
  };
}

/**
 * Check if a Jira comment is a [PART i/N] chunk comment.
 */
export function isChunkComment(comment) {
  const parsed = parseFileAdf(comment.body);
  return parsed.headings.some((h) => PART_HEADING_RE.test(h));
}

/**
 * Lightweight Jira Cloud REST API v3 client built on Node 18 fetch.
 */
export class JiraClient {
  constructor({ baseUrl, email, projectKey, apiToken }) {
    this.baseUrl = baseUrl.replace(/\/+$/, '');
    this.email = email;
    this.projectKey = projectKey;
    this.authHeader = `Basic ${Buffer.from(`${email}:${apiToken}`).toString('base64')}`;
  }

  async request(endpoint, options = {}, attempt = 0) {
    const url = endpoint.startsWith('http') ? endpoint : `${this.baseUrl}${endpoint}`;
    const headers = {
      Authorization: this.authHeader,
      Accept: 'application/json',
      ...(options.body && !(options.body instanceof FormData)
        ? { 'Content-Type': 'application/json' }
        : {}),
      ...(options.headers || {}),
    };

    const res = await fetch(url, {
      ...options,
      headers,
      body:
        options.body && !(options.body instanceof FormData) && typeof options.body !== 'string'
          ? JSON.stringify(options.body)
          : options.body,
    });

    if ((res.status === 429 || res.status >= 500) && attempt < 3) {
      const retryAfterSec = Number(res.headers.get('retry-after') || '0');
      const delayMs = retryAfterSec > 0 ? retryAfterSec * 1000 : 1000 * (attempt + 1);
      await new Promise((r) => setTimeout(r, delayMs));
      return this.request(endpoint, options, attempt + 1);
    }

    if (!res.ok) {
      const text = await res.text();
      throw new Error(`Jira API ${options.method || 'GET'} ${endpoint} failed (${res.status}): ${text}`);
    }

    if (res.status === 204) return null;
    const text = await res.text();
    if (!text) return null;
    const contentType = res.headers.get('content-type') || '';
    if (contentType.includes('application/json')) {
      return JSON.parse(text);
    }
    return text;
  }

  async getMyself() {
    return this.request('/rest/api/3/myself');
  }

  async listProjects() {
    return this.request('/rest/api/3/project/search?maxResults=50');
  }

  async getProject(projectKey = this.projectKey) {
    return this.request(`/rest/api/3/project/${encodeURIComponent(projectKey)}`);
  }

  /**
   * Resolve available issue types for the configured project (handling Epic/Task variations).
   */
  async resolveIssueTypes(projectKey = this.projectKey) {
    const project = await this.getProject(projectKey);
    const issueTypes = project.issueTypes || [];
    const byLower = new Map(issueTypes.map((it) => [it.name.toLowerCase(), it]));
    const taskType =
      byLower.get('task') ||
      issueTypes.find((it) => !it.subtask && it.hierarchyLevel === 0) ||
      issueTypes[0];
    const epicType =
      byLower.get('epic') ||
      issueTypes.find((it) => it.hierarchyLevel === 1) ||
      taskType;

    return {
      project,
      all: issueTypes,
      task: taskType,
      epic: epicType,
      supportsEpic: Boolean(byLower.get('epic') || issueTypes.find((it) => it.hierarchyLevel === 1)),
    };
  }

  /**
   * Search issues using Jira Cloud POST /rest/api/3/search/jql with pagination.
   */
  async searchJql(jql, fields = ['summary', 'labels', 'updated', 'parent'], maxResults = 100) {
    const issues = [];
    let nextPageToken = undefined;

    while (true) {
      try {
        const body = { jql, fields, maxResults };
        if (nextPageToken) body.nextPageToken = nextPageToken;
        const page = await this.request('/rest/api/3/search/jql', {
          method: 'POST',
          body,
        });
        issues.push(...(page.issues || []));
        if (!page.nextPageToken || page.isLast) break;
        nextPageToken = page.nextPageToken;
      } catch (err) {
        if (!String(err.message).includes('(404)') && !String(err.message).includes('(410)')) {
          throw err;
        }
        // Fallback for older Jira Server / Data Center instances
        let startAt = 0;
        while (true) {
          const params = new URLSearchParams({
            jql,
            fields: fields.join(','),
            startAt: String(startAt),
            maxResults: String(maxResults),
          });
          const page = await this.request(`/rest/api/3/search?${params.toString()}`);
          const batch = page.issues || [];
          issues.push(...batch);
          if (issues.length >= (page.total || 0) || batch.length === 0) break;
          startAt += batch.length;
        }
        break;
      }
    }

    return issues;
  }

  async getIssue(issueKey, fields) {
    const query = fields ? `?fields=${encodeURIComponent(fields.join(','))}` : '';
    return this.request(`/rest/api/3/issue/${encodeURIComponent(issueKey)}${query}`);
  }

  async createIssue({ projectKey = this.projectKey, summary, description, issueTypeId, labels = [], parentKey }) {
    const fields = {
      project: { key: projectKey },
      summary,
      description,
      issuetype: { id: issueTypeId },
      labels,
    };
    if (parentKey) {
      fields.parent = { key: parentKey };
    }

    try {
      return await this.request('/rest/api/3/issue', {
        method: 'POST',
        body: { fields },
      });
    } catch (err) {
      // Gracefully retry without parent if project scheme disallows Epic parent on this issue type
      if (parentKey && String(err.message).includes('parent')) {
        delete fields.parent;
        return this.request('/rest/api/3/issue', {
          method: 'POST',
          body: { fields },
        });
      }
      throw err;
    }
  }

  async updateIssue(issueKey, { summary, description, labels, parentKey }) {
    const fields = {};
    if (summary !== undefined) fields.summary = summary;
    if (description !== undefined) fields.description = description;
    if (labels !== undefined) fields.labels = labels;
    if (parentKey) fields.parent = { key: parentKey };

    try {
      await this.request(`/rest/api/3/issue/${encodeURIComponent(issueKey)}`, {
        method: 'PUT',
        body: { fields },
      });
    } catch (err) {
      if (parentKey && String(err.message).includes('parent')) {
        delete fields.parent;
        await this.request(`/rest/api/3/issue/${encodeURIComponent(issueKey)}`, {
          method: 'PUT',
          body: { fields },
        });
      } else {
        throw err;
      }
    }
  }

  async listComments(issueKey) {
    const comments = [];
    let startAt = 0;
    while (true) {
      const res = await this.request(
        `/rest/api/3/issue/${encodeURIComponent(issueKey)}/comment?startAt=${startAt}&maxResults=100`
      );
      const batch = res.comments || [];
      comments.push(...batch);
      if (comments.length >= (res.total || 0) || batch.length === 0) break;
      startAt += batch.length;
    }
    return comments;
  }

  async addComment(issueKey, bodyAdf) {
    return this.request(`/rest/api/3/issue/${encodeURIComponent(issueKey)}/comment`, {
      method: 'POST',
      body: { body: bodyAdf },
    });
  }

  async deleteComment(issueKey, commentId) {
    return this.request(
      `/rest/api/3/issue/${encodeURIComponent(issueKey)}/comment/${encodeURIComponent(commentId)}`,
      { method: 'DELETE' }
    );
  }

  async uploadAttachment(issueKey, filename, buffer) {
    const form = new FormData();
    form.append('file', new Blob([buffer]), filename);
    return this.request(`/rest/api/3/issue/${encodeURIComponent(issueKey)}/attachments`, {
      method: 'POST',
      headers: { 'X-Atlassian-Token': 'no-check' },
      body: form,
    });
  }

  async deleteAttachment(attachmentId) {
    return this.request(`/rest/api/3/attachment/${encodeURIComponent(attachmentId)}`, {
      method: 'DELETE',
    });
  }

  /**
   * Download attachment bytes safely, handling cross-origin signed redirects without forwarding Basic Auth.
   */
  async downloadAttachment(contentUrl) {
    const res = await fetch(contentUrl, {
      headers: { Authorization: this.authHeader },
      redirect: 'manual',
    });

    if (res.status >= 300 && res.status < 400) {
      const location = res.headers.get('location');
      if (!location) {
        throw new Error(`Attachment redirect missing location for ${contentUrl}`);
      }
      const nextUrl = new URL(location, contentUrl).toString();
      const sameOrigin = new URL(nextUrl).origin === new URL(this.baseUrl).origin;
      const redirected = await fetch(nextUrl, {
        headers: sameOrigin ? { Authorization: this.authHeader } : {},
      });
      if (!redirected.ok) {
        throw new Error(`Failed to download redirected attachment (${redirected.status})`);
      }
      return Buffer.from(await redirected.arrayBuffer());
    }

    if (!res.ok) {
      throw new Error(`Failed to download attachment (${res.status})`);
    }
    return Buffer.from(await res.arrayBuffer());
  }

  async linkIssues({ inwardKey, outwardKey, type = 'Relates' }) {
    return this.request('/rest/api/3/issueLink', {
      method: 'POST',
      body: {
        type: { name: type },
        inwardIssue: { key: inwardKey },
        outwardIssue: { key: outwardKey },
      },
    });
  }
}

/**
 * Load the JSON manifest from the [MANIFEST] Jira issue, or create one if missing.
 */
export async function fetchManifestFromJira(client, syncConfig) {
  const { root, manifest: manifestLabel } = syncConfig.labels;
  const jql = `project = "${client.projectKey}" AND labels = "${root}" AND labels = "${manifestLabel}" ORDER BY created ASC`;
  const issues = await client.searchJql(jql, ['summary', 'attachment', 'updated']);
  if (issues.length === 0) return null;

  const issue = issues[0];
  const fullIssue = await client.getIssue(issue.key, ['summary', 'attachment', 'description', 'updated']);
  const attachments = (fullIssue.fields?.attachment || []).filter(
    (a) => a.filename === MANIFEST_FILENAME
  );

  if (attachments.length === 0) {
    return {
      issueKey: fullIssue.key,
      manifest: {
        version: 1,
        repoName: syncConfig.repoName,
        updatedAt: new Date().toISOString(),
        modules: {},
        files: {},
        commits: [],
      },
    };
  }

  attachments.sort((a, b) => (a.created < b.created ? 1 : -1));
  const buf = await client.downloadAttachment(attachments[0].content);
  const manifest = JSON.parse(buf.toString('utf8'));
  return { issueKey: fullIssue.key, manifest };
}

/**
 * Save updated manifest JSON as an attachment + readable summary on the [MANIFEST] issue.
 */
export async function saveManifestToJira(client, syncConfig, manifestIssueKey, manifest) {
  manifest.updatedAt = new Date().toISOString();
  const fullIssue = await client.getIssue(manifestIssueKey, ['attachment']);
  const oldAttachments = (fullIssue.fields?.attachment || []).filter(
    (a) => a.filename === MANIFEST_FILENAME
  );

  await client.uploadAttachment(
    manifestIssueKey,
    MANIFEST_FILENAME,
    Buffer.from(JSON.stringify(manifest, null, 2), 'utf8')
  );

  for (const old of oldAttachments) {
    await client.deleteAttachment(old.id);
  }

  await client.updateIssue(manifestIssueKey, {
    summary: `[MANIFEST] ${syncConfig.repoName} - Code Sync Index`,
    description: buildManifestAdf({
      repoName: syncConfig.repoName,
      manifest,
      baseUrl: client.baseUrl,
      projectKey: client.projectKey,
      commitLabel: syncConfig.labels.commit,
    }),
  });
}

/**
 * Build standard Jira labels for a [FILE] task.
 */
export function buildExpectedFileLabels(syncConfig, relPath, moduleSlug) {
  const pathLabel = `path-${toJiraLabel(relPath).slice(-120)}`;
  return [syncConfig.labels.root, syncConfig.labels.file, moduleSlug, pathLabel];
}

/**
 * Ensure a [MODULE] Epic/Task exists on Jira and is registered in manifest.modules.
 */
export async function ensureModuleIssue(
  client,
  syncConfig,
  issueTypes,
  manifest,
  moduleName,
  moduleSlug
) {
  if (manifest.modules[moduleName]?.issueKey) {
    return manifest.modules[moduleName].issueKey;
  }

  const jql =
    `project = "${client.projectKey}" AND labels = "${syncConfig.labels.root}" ` +
    `AND labels = "${syncConfig.labels.module}" AND labels = "${moduleSlug}"`;
  const existing = await client.searchJql(jql, ['summary']);
  if (existing.length > 0) {
    manifest.modules[moduleName] = { issueKey: existing[0].key, label: moduleSlug };
    return existing[0].key;
  }

  const created = await client.createIssue({
    summary: `[MODULE] ${moduleName}`,
    description: buildModuleAdf({
      moduleName,
      repoName: syncConfig.repoName,
      fileKeys: [],
      baseUrl: client.baseUrl,
    }),
    issueTypeId: issueTypes.epic.id,
    labels: [syncConfig.labels.root, syncConfig.labels.module, moduleSlug],
  });

  manifest.modules[moduleName] = { issueKey: created.key, label: moduleSlug };
  return created.key;
}

/**
 * Refresh [MODULE] Epic descriptions to list all current tracked files in each module.
 */
export async function refreshModuleDescriptions(client, syncConfig, manifest, moduleNames) {
  for (const moduleName of moduleNames) {
    const modEntry = manifest.modules[moduleName];
    if (!modEntry?.issueKey) continue;
    const fileKeys = Object.entries(manifest.files)
      .filter(([, meta]) => meta.module === moduleName)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([p, meta]) => ({ path: p, key: meta.issueKey }));
    await client.updateIssue(modEntry.issueKey, {
      description: buildModuleAdf({
        moduleName,
        repoName: syncConfig.repoName,
        fileKeys,
        baseUrl: client.baseUrl,
      }),
    });
  }
}

/**
 * Rebuild manifest index by scanning all [MODULE] and [FILE] issues in Jira.
 * When manifestIssueKey is provided (non-dry-run), also normalizes missing labels/parent
 * on manually created [FILE] tasks without touching their Description or Attachments.
 */
export async function rebuildManifestFromJira(client, syncConfig, manifestIssueKey) {
  const { root, module: modLabel, file: fileLabel, commit: commitLabel } = syncConfig.labels;
  const [moduleIssues, fileIssues, commitIssues] = await Promise.all([
    client.searchJql(
      `project = "${client.projectKey}" AND labels = "${root}" AND labels = "${modLabel}" ORDER BY created ASC`,
      ['summary', 'labels', 'updated']
    ),
    client.searchJql(
      `project = "${client.projectKey}" AND ((labels = "${root}" AND labels = "${fileLabel}") OR labels = "code-sync-deleted" OR summary ~ "FILE") ORDER BY created ASC`,
      ['summary', 'labels', 'description', 'attachment', 'updated', 'parent']
    ),
    client.searchJql(
      `project = "${client.projectKey}" AND labels = "${root}" AND labels = "${commitLabel}" ORDER BY created ASC`,
      ['summary', 'created', 'issuelinks']
    ),
  ]);

  const modules = {};
  for (const mod of moduleIssues) {
    const name = (mod.fields?.summary || '').replace(/^\[MODULE\]\s*/i, '').trim();
    if (name) {
      modules[name] = {
        issueKey: mod.key,
        label: `mod-${toJiraLabel(name)}`,
      };
    }
  }

  const issueTypes = manifestIssueKey ? await client.resolveIssueTypes(client.projectKey) : null;
  const files = {};
  const deletedSet = new Set();
  const manifestDraft = { modules, files };
  const modulesToRefresh = new Set();

  for (const issue of fileIssues) {
    const summary = (issue.fields?.summary || '').trim();
    const issueLabels = issue.fields?.labels || [];
    const parsed = parseFileAdf(issue.fields?.description);
    const rawRelPath =
      parsed.meta.Path || summary.replace(/^\[(FILE|DELETED)\]\s*/i, '').trim();
    const relPath = toPosixPath(rawRelPath);
    if (issueLabels.includes('code-sync-deleted')) {
      if (relPath) deletedSet.add(relPath);
      continue;
    }
    if (!issueLabels.includes(fileLabel) && !summary.startsWith('[FILE]')) continue;
    if (!relPath) continue;
    const mod = resolveModule(relPath, syncConfig);

    if (manifestIssueKey && issueTypes) {
      const expectedLabels = buildExpectedFileLabels(syncConfig, relPath, mod.moduleSlug);
      const missingLabel = expectedLabels.some((lbl) => !issueLabels.includes(lbl));
      const existingParentKey = issue.fields?.parent?.key || null;
      const expectedModuleKey = modules[mod.moduleName]?.issueKey || null;
      const needsParent = !existingParentKey || (expectedModuleKey && existingParentKey !== expectedModuleKey);

      if (missingLabel || needsParent) {
        const moduleIssueKey = await ensureModuleIssue(
          client,
          syncConfig,
          issueTypes,
          manifestDraft,
          mod.moduleName,
          mod.moduleSlug
        );
        const mergedLabels = Array.from(new Set([...issueLabels, ...expectedLabels]));
        await client.updateIssue(issue.key, {
          labels: mergedLabels,
          parentKey: moduleIssueKey,
        });
        modulesToRefresh.add(mod.moduleName);
        console.log(`  [NORMALIZE] ${relPath} (${issue.key}) -> Parent ${moduleIssueKey} + Labels`);
      }
    }

    files[relPath] = {
      issueKey: issue.key,
      module: mod.moduleName,
      sha256: parsed.meta.SHA256 || '',
      lfSha256: parsed.meta['LF-SHA256'] || '',
      eol: parsed.meta.EOL || 'lf',
      encoding: parsed.meta.Encoding || 'utf8',
      storageMode: parsed.meta.Storage || 'inline',
      updatedAt: parsed.meta.Updated || issue.fields?.updated || '',
      lastCommit: parsed.meta['Last Commit'] || '',
    };
  }

  const commits = commitIssues.slice(-30).map((c) => ({
    issueKey: c.key,
    summary: c.fields?.summary || '',
    timestamp: c.fields?.created || '',
    message: (c.fields?.summary || '').replace(/^\[COMMIT\]\s*[^|]*\|\s*/i, ''),
    changedCount: (c.fields?.issuelinks || []).length,
  }));

  const deletedFiles = Array.from(deletedSet)
    .filter((p) => !files[p])
    .sort();

  const manifest = {
    version: 1,
    repoName: syncConfig.repoName,
    updatedAt: new Date().toISOString(),
    modules,
    files,
    deletedFiles,
    commits,
  };

  if (manifestIssueKey) {
    if (modulesToRefresh.size > 0) {
      await refreshModuleDescriptions(client, syncConfig, manifest, modulesToRefresh);
    }
    await saveManifestToJira(client, syncConfig, manifestIssueKey, manifest);
  }
  return manifest;
}

/**
 * Resolve current git branch name safely.
 */
export async function getGitBranch(rootDir) {
  try {
    const { stdout } = await execFileAsync('git', ['rev-parse', '--abbrev-ref', 'HEAD'], {
      cwd: rootDir,
    });
    return stdout.trim() || 'local';
  } catch {
    return 'local';
  }
}

export { MANIFEST_FILENAME };
