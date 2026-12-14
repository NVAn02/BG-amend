import fs from 'node:fs/promises';
import path from 'node:path';
import {
  JiraClient,
  buildChunkCommentAdf,
  buildCommitAdf,
  buildExpectedFileLabels,
  buildFileAdf,
  buildManifestAdf,
  detectEol,
  ensureModuleIssue,
  fetchManifestFromJira,
  findRepoRoot,
  getGitBranch,
  getGitChangedPaths,
  isBinaryBuffer,
  isChunkComment,
  isPathTracked,
  languageFromPath,
  loadJiraConfig,
  normalizeLf,
  refreshModuleDescriptions,
  resolveModule,
  saveManifestToJira,
  sha256,
  splitTextChunks,
  toJiraLabel,
  toPosixPath,
  walkTrackedFiles,
} from '../../../lib/jira-core.mjs';

function parseArgs(argv) {
  const opts = {
    mode: 'diff',
    files: [],
    message: 'sync: update files',
    dryRun: false,
    force: false,
    attach: null,
  };

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--diff') opts.mode = 'diff';
    else if (arg === '--changed') opts.mode = 'changed';
    else if (arg === '--all') opts.mode = 'all';
    else if (arg === '--dry-run') opts.dryRun = true;
    else if (arg === '--force') opts.force = true;
    else if (arg === '-m' || arg === '--message') {
      opts.message = argv[i + 1] || opts.message;
      i += 1;
    } else if (arg === '--attach') {
      opts.attach = argv[i + 1] || null;
      i += 1;
    } else if (arg === '--files') {
      while (i + 1 < argv.length && !argv[i + 1].startsWith('-')) {
        const raw = argv[i + 1];
        for (const item of raw.split(',')) {
          if (item.trim()) opts.files.push(item.trim());
        }
        i += 1;
      }
      opts.mode = 'files';
    }
  }
  return opts;
}

function formatLocalTimestamp(date = new Date()) {
  const pad = (n) => String(n).padStart(2, '0');
  return (
    `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ` +
    `${pad(date.getHours())}:${pad(date.getMinutes())}`
  );
}

async function resolveExplicitFiles(rootDir, syncConfig, inputs) {
  const resolved = new Set();
  for (const input of inputs) {
    const abs = path.resolve(rootDir, input);
    const stat = await fs.stat(abs);
    if (stat.isDirectory()) {
      const prefix = toPosixPath(path.relative(rootDir, abs));
      const all = await walkTrackedFiles(rootDir, syncConfig);
      for (const f of all) {
        if (!prefix || f === prefix || f.startsWith(`${prefix}/`)) {
          resolved.add(f);
        }
      }
    } else if (stat.isFile()) {
      const rel = toPosixPath(path.relative(rootDir, abs));
      if (isPathTracked(rel, syncConfig)) {
        resolved.add(rel);
      }
    }
  }
  return Array.from(resolved).sort();
}

async function ensureManifest(client, syncConfig, issueTypes) {
  const existing = await fetchManifestFromJira(client, syncConfig);
  if (existing) return existing;

  const manifest = {
    version: 1,
    repoName: syncConfig.repoName,
    updatedAt: new Date().toISOString(),
    modules: {},
    files: {},
    commits: [],
  };

  const created = await client.createIssue({
    summary: `[MANIFEST] ${syncConfig.repoName} - Code Sync Index`,
    description: buildManifestAdf({
      repoName: syncConfig.repoName,
      manifest,
      baseUrl: client.baseUrl,
      projectKey: client.projectKey,
      commitLabel: syncConfig.labels.commit,
    }),
    issueTypeId: issueTypes.task.id,
    labels: [syncConfig.labels.root, syncConfig.labels.manifest],
  });

  await saveManifestToJira(client, syncConfig, created.key, manifest);
  return { issueKey: created.key, manifest };
}

async function inspectFileState(rootDir, relPath, limits) {
  const absPath = path.join(rootDir, relPath);
  const buffer = await fs.readFile(absPath);
  if (buffer.length > limits.maxFileBytes) {
    return { skippedReason: `exceeds maxFileBytes (${buffer.length} > ${limits.maxFileBytes})` };
  }
  const binary = isBinaryBuffer(buffer);
  const rawSha = sha256(buffer);

  if (binary) {
    return {
      relPath,
      buffer,
      binary: true,
      rawSha,
      lfSha: rawSha,
      eol: 'binary',
      encoding: 'base64',
      size: buffer.length,
      lines: 0,
      content: null,
      language: 'text',
    };
  }

  const text = buffer.toString('utf8');
  const eol = detectEol(text);
  const lfText = normalizeLf(text);
  return {
    relPath,
    buffer,
    binary: false,
    rawSha,
    lfSha: sha256(lfText),
    eol,
    encoding: 'utf8',
    size: buffer.length,
    lines: lfText === '' ? 0 : lfText.split('\n').length,
    content: lfText,
    language: languageFromPath(relPath),
  };
}

async function findExistingFileIssue(client, syncConfig, relPath, manifest) {
  if (manifest.files[relPath]?.issueKey) {
    return manifest.files[relPath].issueKey;
  }
  const pathLabel = `path-${toJiraLabel(relPath).slice(-120)}`;
  const jql =
    `project = "${client.projectKey}" AND labels = "${syncConfig.labels.root}" ` +
    `AND labels = "${syncConfig.labels.file}" AND labels = "${pathLabel}"`;
  const matches = await client.searchJql(jql, ['summary']);
  return matches.length > 0 ? matches[0].key : null;
}

async function pushSingleFile({
  client,
  syncConfig,
  issueTypes,
  manifest,
  fileState,
  moduleIssueKey,
  moduleName,
  moduleSlug,
  commitMessage,
  attachMode,
}) {
  const { relPath } = fileState;
  const maxInline = syncConfig.limits.maxInlineChars;
  const chunkChars = syncConfig.limits.chunkChars;

  let storageMode = 'inline';
  let chunks = [];
  if (fileState.binary) {
    storageMode = 'attachment';
  } else if (fileState.content.length > maxInline) {
    storageMode = 'chunked';
    chunks = splitTextChunks(fileState.content, chunkChars);
  }

  const updatedAt = new Date().toISOString();
  const description = buildFileAdf({
    relPath,
    moduleName,
    sha256Hex: fileState.rawSha,
    lfSha256Hex: fileState.lfSha,
    eol: fileState.eol,
    encoding: fileState.encoding,
    size: fileState.size,
    lines: fileState.lines,
    updatedAt,
    commitMessage,
    content: fileState.content || '',
    language: fileState.language,
    storageMode,
    chunkCount: chunks.length,
  });

  const labels = buildExpectedFileLabels(syncConfig, relPath, moduleSlug);
  const summary = `[FILE] ${relPath}`;

  let issueKey = await findExistingFileIssue(client, syncConfig, relPath, manifest);
  const isNew = !issueKey;

  if (isNew) {
    const created = await client.createIssue({
      summary,
      description,
      issueTypeId: issueTypes.task.id,
      labels,
      parentKey: moduleIssueKey,
    });
    issueKey = created.key;
  } else {
    await client.updateIssue(issueKey, {
      summary,
      description,
      labels,
      parentKey: moduleIssueKey,
    });
  }

  // Clean up old [PART i/N] comments when updating an existing issue
  if (!isNew) {
    const existingComments = await client.listComments(issueKey);
    for (const c of existingComments) {
      if (isChunkComment(c)) {
        await client.deleteComment(issueKey, c.id);
      }
    }
  }

  // Post chunk comments if file exceeds inline Description size
  for (let idx = 0; idx < chunks.length; idx += 1) {
    await client.addComment(
      issueKey,
      buildChunkCommentAdf({
        relPath,
        partIndex: idx + 1,
        totalParts: chunks.length,
        sha256Hex: fileState.rawSha,
        content: chunks[idx],
        language: fileState.language,
      })
    );
  }

  // Upload raw file attachment if required or always enabled
  const shouldAttach =
    storageMode !== 'inline' || attachMode === 'always';
  if (shouldAttach) {
    const filename = path.posix.basename(relPath);
    const full = await client.getIssue(issueKey, ['attachment']);
    const stale = (full.fields?.attachment || []).filter((a) => a.filename === filename);
    await client.uploadAttachment(issueKey, filename, fileState.buffer);
    for (const old of stale) {
      await client.deleteAttachment(old.id);
    }
  }

  // Record concise commit note on the file issue
  await client.addComment(issueKey, {
    type: 'doc',
    version: 1,
    content: [
      {
        type: 'paragraph',
        content: [
          { type: 'text', text: `[COMMIT ${updatedAt}] `, marks: [{ type: 'strong' }] },
          { type: 'text', text: `${commitMessage} | sha256:${fileState.rawSha.slice(0, 12)}` },
        ],
      },
    ],
  });

  manifest.files[relPath] = {
    issueKey,
    module: moduleName,
    sha256: fileState.rawSha,
    lfSha256: fileState.lfSha,
    eol: fileState.eol,
    encoding: fileState.encoding,
    storageMode,
    size: fileState.size,
    updatedAt,
    lastCommit: commitMessage,
  };

  return { issueKey, isNew, storageMode };
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  const rootDir = await findRepoRoot();
  const { credentials, syncConfig } = await loadJiraConfig(rootDir);
  const attachMode = opts.attach || syncConfig.attachMode || 'auto';

  const client = new JiraClient(credentials);
  const issueTypes = await client.resolveIssueTypes(credentials.projectKey);

  const manifestState = opts.dryRun
    ? (await fetchManifestFromJira(client, syncConfig)) || {
        issueKey: '(new)',
        manifest: { modules: {}, files: {}, commits: [] },
      }
    : await ensureManifest(client, syncConfig, issueTypes);

  const { issueKey: manifestIssueKey, manifest } = manifestState;

  let candidatePaths = [];
  let deletedPaths = [];

  if (opts.mode === 'files') {
    candidatePaths = await resolveExplicitFiles(rootDir, syncConfig, opts.files);
  } else if (opts.mode === 'changed') {
    const gitState = await getGitChangedPaths(rootDir, syncConfig);
    candidatePaths = gitState.changed;
    deletedPaths = gitState.deleted.filter((p) => Boolean(manifest.files[p]));
  } else {
    candidatePaths = await walkTrackedFiles(rootDir, syncConfig);
    if (opts.mode === 'diff') {
      const existingSet = new Set(candidatePaths);
      deletedPaths = Object.keys(manifest.files).filter((p) => !existingSet.has(p));
    }
  }

  const toPush = [];
  const skipped = [];

  for (const relPath of candidatePaths) {
    const state = await inspectFileState(rootDir, relPath, syncConfig.limits);
    if (state.skippedReason) {
      skipped.push({ relPath, reason: state.skippedReason });
      continue;
    }
    const prev = manifest.files[relPath];
    if (!opts.force && prev && prev.sha256 === state.rawSha) {
      continue;
    }
    toPush.push({ state, isNew: !prev });
  }

  if (toPush.length === 0 && deletedPaths.length === 0) {
    console.log('No changes to commit to Jira.');
    if (skipped.length > 0) {
      console.log(`Skipped ${skipped.length} file(s):`);
      for (const s of skipped) console.log(`  - ${s.relPath}: ${s.reason}`);
    }
    return;
  }

  console.log(
    `Jira Commit Plan (${opts.dryRun ? 'DRY RUN' : 'LIVE'}) -> Project ${credentials.projectKey}`
  );
  for (const item of toPush) {
    const tag = item.isNew ? 'ADD' : 'MOD';
    console.log(`  [${tag}] ${item.state.relPath} (${item.state.size} bytes)`);
  }
  for (const del of deletedPaths) {
    console.log(`  [DEL] ${del}`);
  }
  if (skipped.length > 0) {
    for (const s of skipped) console.log(`  [SKIP] ${s.relPath} (${s.reason})`);
  }

  if (opts.dryRun) return;

  const added = [];
  const modified = [];
  const affectedModules = new Set();

  for (const item of toPush) {
    const { moduleName, moduleSlug } = resolveModule(item.state.relPath, syncConfig);
    affectedModules.add(moduleName);
    const moduleIssueKey = await ensureModuleIssue(
      client,
      syncConfig,
      issueTypes,
      manifest,
      moduleName,
      moduleSlug
    );

    const res = await pushSingleFile({
      client,
      syncConfig,
      issueTypes,
      manifest,
      fileState: item.state,
      moduleIssueKey,
      moduleName,
      moduleSlug,
      commitMessage: opts.message,
      attachMode,
    });

    if (res.isNew) added.push(item.state.relPath);
    else modified.push(item.state.relPath);
    console.log(`  -> ${item.state.relPath} => ${res.issueKey} (${res.storageMode})`);
  }

  for (const del of deletedPaths) {
    const prev = manifest.files[del];
    if (prev?.issueKey) {
      await client.updateIssue(prev.issueKey, {
        summary: `[DELETED] ${del}`,
        labels: [syncConfig.labels.root, 'code-sync-deleted'],
      });
    }
    delete manifest.files[del];
  }

  // Refresh affected [MODULE] descriptions with current file index
  await refreshModuleDescriptions(client, syncConfig, manifest, affectedModules);

  // Create [COMMIT] task linking all changed files
  const commitTs = formatLocalTimestamp();
  const branch = await getGitBranch(rootDir);
  const commitIssue = await client.createIssue({
    summary: `[COMMIT] ${commitTs} | ${opts.message}`,
    description: buildCommitAdf({
      message: opts.message,
      timestamp: commitTs,
      branch,
      added,
      modified,
      deleted: deletedPaths,
      fileIssueMap: manifest.files,
      baseUrl: credentials.baseUrl,
    }),
    issueTypeId: issueTypes.task.id,
    labels: [syncConfig.labels.root, syncConfig.labels.commit],
  });

  for (const relPath of [...added, ...modified]) {
    const targetKey = manifest.files[relPath]?.issueKey;
    if (!targetKey) continue;
    try {
      await client.linkIssues({ inwardKey: commitIssue.key, outwardKey: targetKey });
    } catch (err) {
      console.warn(`Warning: could not link ${commitIssue.key} -> ${targetKey}: ${err.message}`);
    }
  }

  manifest.commits = manifest.commits || [];
  manifest.commits.push({
    issueKey: commitIssue.key,
    timestamp: commitTs,
    message: opts.message,
    changedCount: added.length + modified.length + deletedPaths.length,
  });
  if (manifest.commits.length > 50) {
    manifest.commits = manifest.commits.slice(-50);
  }

  await saveManifestToJira(client, syncConfig, manifestIssueKey, manifest);

  console.log(`\nCommit synced successfully!`);
  console.log(`  Commit Task : ${commitIssue.key}`);
  console.log(`  Manifest    : ${manifestIssueKey}`);
  console.log(`  Summary     : ${added.length} added, ${modified.length} modified, ${deletedPaths.length} deleted`);
}

main().catch((err) => {
  console.error(`Error: ${err.message}`);
  process.exit(1);
});
