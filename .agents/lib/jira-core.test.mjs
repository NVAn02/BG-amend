import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';
import {
  applyEol,
  buildChunkCommentAdf,
  buildCommitAdf,
  buildFileAdf,
  buildManifestAdf,
  detectEol,
  extractChunkedComments,
  isChunkComment,
  isPathTracked,
  normalizeLf,
  parseDotEnv,
  parseFileAdf,
  resolveModule,
  sha256,
  splitTextChunks,
} from './jira-core.mjs';

test('resolveModule maps BG amend folder hierarchy scientifically', async () => {
  const cfg = JSON.parse(
    await fs.readFile(path.resolve(process.cwd(), '.jira-sync.json'), 'utf8')
  );

  assert.deepEqual(
    resolveModule('src/app/tabs/overview/components/overview-general-info/OverviewGeneralInfo.jsx', cfg),
    { moduleName: 'src/app/tabs/overview', moduleSlug: 'mod-src-app-tabs-overview' }
  );
  assert.deepEqual(resolveModule('src/components/ui/SectionCard.jsx', cfg), {
    moduleName: 'src/components',
    moduleSlug: 'mod-src-components',
  });
  assert.deepEqual(resolveModule('src/App.jsx', cfg), {
    moduleName: 'src/core',
    moduleSlug: 'mod-src-core',
  });
  assert.deepEqual(resolveModule('package.json', cfg), {
    moduleName: 'root',
    moduleSlug: 'mod-root',
  });
  assert.deepEqual(resolveModule('.agents/skills/jira-commit/SKILL.md', cfg), {
    moduleName: 'agents/skills/jira-commit',
    moduleSlug: 'mod-agents-skills-jira-commit',
  });
});

test('isPathTracked ignores secrets and build outputs while tracking source and skills', async () => {
  const cfg = JSON.parse(
    await fs.readFile(path.resolve(process.cwd(), '.jira-sync.json'), 'utf8')
  );

  assert.equal(isPathTracked('.env.jira.local', cfg), false);
  assert.equal(isPathTracked('.env.local', cfg), false);
  assert.equal(isPathTracked('node_modules/react/index.js', cfg), false);
  assert.equal(isPathTracked('dist/v1.0.0/index.html', cfg), false);
  assert.equal(isPathTracked('src/app/tabs/overview/OverviewTab.jsx', cfg), true);
  assert.equal(isPathTracked('.agents/skills/jira-pull/SKILL.md', cfg), true);
  assert.equal(isPathTracked('.jira-sync.json', cfg), true);
});

test('buildFileAdf and parseFileAdf round-trip code and CRLF/LF integrity', () => {
  const original = 'const a = 1;\r\nconst b = "hello: world | test";\r\n';
  const eol = detectEol(original);
  const lf = normalizeLf(original);
  const rawHash = sha256(Buffer.from(original, 'utf8'));
  const lfHash = sha256(lf);

  const adf = buildFileAdf({
    relPath: 'src/example.js',
    moduleName: 'src/core',
    sha256Hex: rawHash,
    lfSha256Hex: lfHash,
    eol,
    encoding: 'utf8',
    size: Buffer.byteLength(original),
    lines: 2,
    updatedAt: '2026-12-14T16:00:00.000Z',
    commitMessage: 'test commit',
    content: lf,
    language: 'javascript',
    storageMode: 'inline',
    chunkCount: 0,
  });

  const parsed = parseFileAdf(adf);
  assert.equal(parsed.meta.Path, 'src/example.js');
  assert.equal(parsed.meta.SHA256, rawHash);
  assert.equal(parsed.meta.EOL, 'crlf');
  assert.equal(parsed.codeBlocks.length, 1);

  const restored = applyEol(parsed.codeBlocks[0].code, parsed.meta.EOL);
  assert.equal(restored, original);
  assert.equal(sha256(Buffer.from(restored, 'utf8')), rawHash);
});

test('splitTextChunks and extractChunkedComments reassemble multi-part files losslessly', () => {
  const lines = Array.from({ length: 40 }, (_, i) => `export const line${i} = ${i};`);
  const fullText = lines.join('\n');
  const chunks = splitTextChunks(fullText, 250);
  assert.ok(chunks.length > 1);

  const comments = chunks.map((chunk, idx) => ({
    id: String(idx + 1),
    updated: '2026-12-14T16:00:00.000Z',
    body: buildChunkCommentAdf({
      relPath: 'src/big.js',
      partIndex: idx + 1,
      totalParts: chunks.length,
      sha256Hex: sha256(fullText),
      content: chunk,
      language: 'javascript',
    }),
  }));

  assert.equal(isChunkComment(comments[0]), true);
  const extracted = extractChunkedComments(comments.slice().reverse());
  assert.equal(extracted.text, fullText);
});

test('parseDotEnv parses values with equals signs and quotes', () => {
  const env = parseDotEnv(`
# comment
JIRA_BASE_URL=https://demo.atlassian.net/
JIRA_EMAIL="dev@example.com"
JIRA_API_TOKEN=abc=123=
`);
  assert.equal(env.JIRA_BASE_URL, 'https://demo.atlassian.net/');
  assert.equal(env.JIRA_EMAIL, 'dev@example.com');
  assert.equal(env.JIRA_API_TOKEN, 'abc=123=');
});

test('buildManifestAdf and buildCommitAdf emit clickable Jira issue and JQL links', () => {
  const manifestAdf = buildManifestAdf({
    repoName: 'BG amend',
    baseUrl: 'https://demo.atlassian.net/',
    projectKey: 'KAN',
    manifest: {
      updatedAt: '2026-12-15T00:00:00Z',
      modules: { root: { issueKey: 'KAN-10' } },
      files: { 'a.js': { issueKey: 'KAN-11' } },
      commits: [{ issueKey: 'KAN-181', timestamp: '2026-12-15', message: 'msg', changedCount: 1 }],
    },
  });
  const manifestJson = JSON.stringify(manifestAdf);
  assert.match(manifestJson, /https:\/\/demo\.atlassian\.net\/browse\/KAN-181/);
  assert.match(manifestJson, /https:\/\/demo\.atlassian\.net\/issues\/\?jql=/);

  const commitAdf = buildCommitAdf({
    message: 'test',
    timestamp: '2026-12-15',
    branch: 'main',
    added: ['a.js'],
    modified: [],
    deleted: [],
    fileIssueMap: { 'a.js': { issueKey: 'KAN-11' } },
    baseUrl: 'https://demo.atlassian.net',
  });
  assert.match(JSON.stringify(commitAdf), /https:\/\/demo\.atlassian\.net\/browse\/KAN-11/);
});
