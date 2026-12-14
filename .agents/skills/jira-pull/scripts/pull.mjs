import fs from 'node:fs/promises';
import path from 'node:path';
import {
  JiraClient,
  adfNodeToText,
  applyEol,
  extractChunkedComments,
  fetchManifestFromJira,
  findRepoRoot,
  loadJiraConfig,
  parseFileAdf,
  rebuildManifestFromJira,
  saveManifestToJira,
  sha256,
  toPosixPath,
} from '../../../lib/jira-core.mjs';

function parseArgs(argv) {
  const opts = {
    dryRun: false,
    only: null,
    commitKey: null,
    rebuildIndex: false,
    noBackup: false,
  };

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--dry-run') opts.dryRun = true;
    else if (arg === '--rebuild-index') opts.rebuildIndex = true;
    else if (arg === '--no-backup') opts.noBackup = true;
    else if (arg === '--only') {
      opts.only = toPosixPath(argv[i + 1] || '');
      i += 1;
    } else if (arg === '--commit') {
      opts.commitKey = (argv[i + 1] || '').toUpperCase();
      i += 1;
    }
  }
  return opts;
}

function safeResolveTarget(rootDir, relPath) {
  const normalized = toPosixPath(relPath);
  if (!normalized || normalized.startsWith('/') || normalized.includes('..')) {
    throw new Error(`Unsafe relative path rejected: "${relPath}"`);
  }
  const abs = path.resolve(rootDir, normalized);
  const rootWithSep = rootDir.endsWith(path.sep) ? rootDir : `${rootDir}${path.sep}`;
  if (!abs.startsWith(rootWithSep)) {
    throw new Error(`Path escapes repository root: "${relPath}"`);
  }
  return abs;
}

async function resolveCommitTargets(client, commitKey) {
  const commitIssue = await client.getIssue(commitKey, ['summary', 'issuelinks', 'description']);
  const linkedKeys = new Set();
  for (const link of commitIssue.fields?.issuelinks || []) {
    if (link.outwardIssue?.key) linkedKeys.add(link.outwardIssue.key);
    if (link.inwardIssue?.key) linkedKeys.add(link.inwardIssue.key);
  }
  return {
    summary: commitIssue.fields?.summary || commitKey,
    linkedKeys: Array.from(linkedKeys),
  };
}

async function extractFileBuffer(client, issue, relPath) {
  const fields = issue.fields || {};
  const parsed = parseFileAdf(fields.description);
  const meta = parsed.meta;
  const eol = meta.EOL || 'lf';
  const storageMode = meta.Storage || (parsed.codeBlocks.length > 0 ? 'inline' : 'attachment');
  const filename = path.posix.basename(toPosixPath(relPath));

  const attachments = (fields.attachment || [])
    .filter((a) => a.filename === filename || fields.attachment.length === 1)
    .sort((a, b) => (a.created < b.created ? 1 : -1));
  const latestAttachment = attachments[0] || null;

  // Prefer attachment for binary/attachment-only files
  if (storageMode === 'attachment') {
    if (latestAttachment) {
      return client.downloadAttachment(latestAttachment.content);
    }
    if (meta.Storage === 'attachment') {
      throw new Error(`No attachment found for binary/attachment issue ${issue.key}`);
    }
    // Fallback for manually created tasks with plain-text or empty Description
    const plainLines = (fields.description?.content || [])
      .filter((node) => node.type !== 'panel')
      .map((node) => adfNodeToText(node));
    const plainText = plainLines.join('\n');
    return Buffer.from(applyEol(plainText, eol), 'utf8');
  }

  // For chunked files, try reassembling [PART i/N] comments or fall back to attachment
  if (storageMode === 'chunked') {
    const comments = await client.listComments(issue.key);
    const chunked = extractChunkedComments(comments);
    if (latestAttachment && (!chunked || latestAttachment.created > chunked.updatedAt)) {
      return client.downloadAttachment(latestAttachment.content);
    }
    if (chunked) {
      return Buffer.from(applyEol(chunked.text, eol), 'utf8');
    }
    if (latestAttachment) {
      return client.downloadAttachment(latestAttachment.content);
    }
    throw new Error(`No chunk comments or attachment found on ${issue.key}`);
  }

  // Inline codeBlock: use latest attachment only if uploaded after the description was updated
  if (parsed.codeBlocks.length > 0) {
    const descUpdated = meta.Updated || fields.updated || '';
    if (latestAttachment && descUpdated && latestAttachment.created > descUpdated) {
      return client.downloadAttachment(latestAttachment.content);
    }
    const text = applyEol(parsed.codeBlocks[0].code, eol);
    return Buffer.from(text, 'utf8');
  }

  if (latestAttachment) {
    return client.downloadAttachment(latestAttachment.content);
  }

  throw new Error(`No codeBlock or attachment found on ${issue.key}`);
}

async function backupLocalFile(rootDir, backupStamp, relPath) {
  const src = safeResolveTarget(rootDir, relPath);
  const dst = path.join(rootDir, '.jira-sync-backup', backupStamp, relPath);
  await fs.mkdir(path.dirname(dst), { recursive: true });
  await fs.copyFile(src, dst);
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  const rootDir = await findRepoRoot();
  const { credentials, syncConfig } = await loadJiraConfig(rootDir);
  const client = new JiraClient(credentials);

  const manifestState = await fetchManifestFromJira(client, syncConfig);
  const prevManifestPaths = new Set(Object.keys(manifestState?.manifest?.files || {}));
  let manifest;

  if (opts.rebuildIndex || !manifestState) {
    console.log('Scanning Jira [FILE] issues directly...');
    manifest = await rebuildManifestFromJira(
      client,
      syncConfig,
      opts.dryRun ? null : manifestState?.issueKey
    );
  } else {
    manifest = manifestState.manifest;
  }

  let targets = Object.entries(manifest.files || {}).map(([relPath, entry]) => ({
    relPath,
    issueKey: entry.issueKey,
    expectedSha: entry.sha256 || '',
  }));

  if (opts.commitKey) {
    const commitInfo = await resolveCommitTargets(client, opts.commitKey);
    console.log(`Pulling from commit ${opts.commitKey}: ${commitInfo.summary}`);
    const keySet = new Set(commitInfo.linkedKeys);
    targets = targets.filter((t) => keySet.has(t.issueKey));

    // Also include linked [FILE] issues not yet in manifest
    const knownKeys = new Set(targets.map((t) => t.issueKey));
    for (const key of commitInfo.linkedKeys) {
      if (!knownKeys.has(key)) {
        const issue = await client.getIssue(key, ['summary', 'description']);
        const parsed = parseFileAdf(issue.fields?.description);
        const relPath =
          parsed.meta.Path || (issue.fields?.summary || '').replace(/^\[FILE\]\s*/i, '').trim();
        if (relPath) {
          targets.push({ relPath, issueKey: key, expectedSha: parsed.meta.SHA256 || '' });
        }
      }
    }
  }

  if (opts.only) {
    targets = targets.filter(
      (t) => t.relPath === opts.only || t.relPath.startsWith(`${opts.only.replace(/\/+$/, '')}/`)
    );
  }

  targets.sort((a, b) => a.relPath.localeCompare(b.relPath));

  if (targets.length === 0) {
    console.log('No matching files found on Jira to pull.');
    return;
  }

  const backupStamp = new Date().toISOString().replace(/[:.]/g, '-');
  let addedCount = 0;
  let updatedCount = 0;
  let deletedCount = 0;
  let unchangedCount = 0;
  let manifestDirty = false;

  console.log(`Jira Pull (${opts.dryRun ? 'DRY RUN' : 'LIVE'}) -> ${targets.length} file(s) checked`);

  for (const target of targets) {
    const absPath = safeResolveTarget(rootDir, target.relPath);
    let localBuf = null;
    try {
      localBuf = await fs.readFile(absPath);
    } catch {
      // File does not exist locally yet
    }

    const localSha = localBuf ? sha256(localBuf) : null;

    // Fast path: if manifest SHA matches local file and not rebuilding index, skip API fetch
    if (!opts.rebuildIndex && localSha && target.expectedSha && localSha === target.expectedSha) {
      unchangedCount += 1;
      continue;
    }

    const issue = await client.getIssue(target.issueKey, [
      'summary',
      'description',
      'attachment',
      'updated',
    ]);
    const remoteBuf = await extractFileBuffer(client, issue, target.relPath);
    const remoteSha = sha256(remoteBuf);

    if (!opts.dryRun && manifest.files?.[target.relPath] && manifest.files[target.relPath].sha256 !== remoteSha) {
      manifest.files[target.relPath].sha256 = remoteSha;
      manifestDirty = true;
    }

    if (localSha && localSha === remoteSha) {
      unchangedCount += 1;
      continue;
    }

    const action = localBuf ? 'UPDATE' : 'ADD';
    console.log(`  [${action}] ${target.relPath} (${target.issueKey}, ${remoteBuf.length} bytes)`);

    if (!opts.dryRun) {
      if (localBuf && !opts.noBackup) {
        await backupLocalFile(rootDir, backupStamp, target.relPath);
      }
      await fs.mkdir(path.dirname(absPath), { recursive: true });
      await fs.writeFile(absPath, remoteBuf);
    }

    if (action === 'ADD') addedCount += 1;
    else updatedCount += 1;
  }

  // Detect files deleted on Jira (either removed since previous manifest or labeled code-sync-deleted)
  if (!opts.commitKey) {
    const activeFiles = manifest.files || {};
    const deleteCandidates = new Set();
    for (const prevPath of prevManifestPaths) {
      if (!activeFiles[prevPath]) deleteCandidates.add(prevPath);
    }
    for (const delPath of manifest.deletedFiles || []) {
      if (!activeFiles[delPath]) deleteCandidates.add(delPath);
    }

    let deleteList = Array.from(deleteCandidates).sort();
    if (opts.only) {
      const prefix = opts.only.replace(/\/+$/, '');
      deleteList = deleteList.filter((p) => p === prefix || p.startsWith(`${prefix}/`));
    }

    for (const relPath of deleteList) {
      const absPath = safeResolveTarget(rootDir, relPath);
      try {
        await fs.access(absPath);
      } catch {
        continue;
      }
      console.log(`  [DELETE] ${relPath} (deleted on Jira)`);
      if (!opts.dryRun) {
        if (!opts.noBackup) {
          await backupLocalFile(rootDir, backupStamp, relPath);
        }
        await fs.unlink(absPath);
      }
      deletedCount += 1;
    }
  }

  if (manifestDirty && manifestState?.issueKey && !opts.dryRun) {
    await saveManifestToJira(client, syncConfig, manifestState.issueKey, manifest);
  }

  console.log(
    `\nPull complete: ${addedCount} added, ${updatedCount} updated, ${deletedCount} deleted, ${unchangedCount} unchanged.`
  );
  if (!opts.dryRun && !opts.noBackup && (updatedCount > 0 || deletedCount > 0)) {
    console.log(`Backups saved to .jira-sync-backup/${backupStamp}/`);
  }
}

main().catch((err) => {
  console.error(`Error: ${err.message}`);
  process.exit(1);
});
