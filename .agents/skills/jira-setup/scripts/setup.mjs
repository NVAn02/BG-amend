import {
  JiraClient,
  buildManifestAdf,
  fetchManifestFromJira,
  findRepoRoot,
  loadJiraConfig,
  saveManifestToJira,
} from '../../../lib/jira-core.mjs';

function parseArgs(argv) {
  const args = new Set(argv);
  return {
    listProjects: args.has('--list-projects'),
    check: args.has('--check'),
    init: args.has('--init'),
  };
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (!opts.listProjects && !opts.check && !opts.init) {
    opts.check = true;
  }

  const rootDir = await findRepoRoot();
  const { credentials, syncConfig } = await loadJiraConfig(rootDir, {
    requireProject: !opts.listProjects,
  });

  const client = new JiraClient(credentials);
  const me = await client.getMyself();
  console.log(`Authenticated as: ${me.displayName} (${me.emailAddress || credentials.email})`);

  if (opts.listProjects) {
    const res = await client.listProjects();
    const projects = res.values || [];
    console.log(`\nAccessible Projects (${projects.length}):`);
    for (const p of projects) {
      console.log(`  - ${p.key}: ${p.name} (${p.projectTypeKey})`);
    }
    return;
  }

  const issueTypes = await client.resolveIssueTypes(credentials.projectKey);
  console.log(`Project: ${issueTypes.project.key} - ${issueTypes.project.name}`);
  console.log(
    `Issue Types -> Task: ${issueTypes.task?.name} (${issueTypes.task?.id}), ` +
      `Module (${issueTypes.supportsEpic ? 'Epic' : 'Task fallback'}): ${issueTypes.epic?.name} (${issueTypes.epic?.id})`
  );

  const existingManifest = await fetchManifestFromJira(client, syncConfig);
  if (existingManifest) {
    const fileCount = Object.keys(existingManifest.manifest.files || {}).length;
    console.log(`Manifest: FOUND (${existingManifest.issueKey}) - ${fileCount} tracked files`);
    return;
  }

  if (!opts.init) {
    console.log('Manifest: NOT FOUND. Run with --init to create [MANIFEST] index on Jira.');
    return;
  }

  const initialManifest = {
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
      manifest: initialManifest,
      baseUrl: credentials.baseUrl,
      projectKey: credentials.projectKey,
      commitLabel: syncConfig.labels.commit,
    }),
    issueTypeId: issueTypes.task.id,
    labels: [syncConfig.labels.root, syncConfig.labels.manifest],
  });

  await saveManifestToJira(client, syncConfig, created.key, initialManifest);
  console.log(`Manifest created: ${created.key}`);
}

main().catch((err) => {
  console.error(`Error: ${err.message}`);
  process.exit(1);
});
