---
name: jira-setup
description: >-
  Configure, verify, and initialize the Jira Code Sync workspace connection,
  project issue types, and [MANIFEST] root index issue. Use when the user sets
  up Jira credentials, changes project key, tests Jira API authentication, or
  initializes a Jira board to store code.
---

# Jira Setup Skill

Verifies Atlassian Jira Cloud credentials in `.env.jira.local`, inspects available
project issue types (`Epic`, `Task`), and initializes the `[MANIFEST]` root index
issue in Jira.

## Prerequisites

Ensure `.env.jira.local` (gitignored) exists at the repository root with:

- `JIRA_BASE_URL` (e.g. `https://your-company.atlassian.net`)
- `JIRA_EMAIL` (Atlassian account email)
- `JIRA_PROJECT_KEY` (Jira project key, e.g. `BG`)
- `JIRA_API_TOKEN` (Atlassian API token)

Use [`.env.jira.example`](../../../.env.jira.example) as a template if needed.

## Commands

Run from the repository root:

1. **List accessible Jira projects** (useful if project key is unknown):
   ```powershell
   node .agents/skills/jira-setup/scripts/setup.mjs --list-projects
   ```
2. **Verify auth, project access, and issue types**:
   ```powershell
   node .agents/skills/jira-setup/scripts/setup.mjs --check
   ```
3. **Initialize the `[MANIFEST]` root index task on Jira**:
   ```powershell
   node .agents/skills/jira-setup/scripts/setup.mjs --init
   ```

## Validation

- `--check` prints the authenticated user, project name, detected `Epic`/`Task` issue type IDs, and whether `[MANIFEST]` exists.
- `--init` creates `[MANIFEST] <repoName> - Code Sync Index` if missing and uploads an initial `jira-sync-manifest.json` attachment.
