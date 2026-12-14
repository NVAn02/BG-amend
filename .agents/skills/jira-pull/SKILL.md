---
name: jira-pull
description: >-
  Pull code files from Jira back to the local workspace using the [MANIFEST]
  index, a specific [COMMIT] issue key, or a folder/file filter. Safely backs
  up modified local files before overwriting and verifies SHA-256 integrity. Use
  when the user asks to pull, fetch, download, or sync code from Jira to local.
---

# Jira Pull Skill

Downloads code files stored in Jira `[FILE]` tasks back into the local repository.

## Default Operating Mode (Manual Jira Edits on Company PC)

Because changes from the company PC are made **manually in Jira UI** (editing `[FILE]` tasks or creating new `[FILE]` tasks on the web without running `commit.mjs`), default to `--rebuild-index` when pulling from Jira on the personal PC so manual UI edits are never skipped by a stale manifest cache.

## Workflow

1. **Preview changes from Jira first (recommended default with `--rebuild-index --dry-run`)**:
   ```powershell
   node .agents/skills/jira-pull/scripts/pull.mjs --rebuild-index --dry-run
   ```
2. **Pull all updated files from Jira (manual UI edits + script commits)**:
   ```powershell
   node .agents/skills/jira-pull/scripts/pull.mjs --rebuild-index
   ```
3. **Fast pull via `[MANIFEST]`** (when sure no manual Jira UI edits happened):
   ```powershell
   node .agents/skills/jira-pull/scripts/pull.mjs --dry-run
   node .agents/skills/jira-pull/scripts/pull.mjs
   ```
4. **Pull only files from a specific `[COMMIT]` task**:
   ```powershell
   node .agents/skills/jira-pull/scripts/pull.mjs --commit PROJ-42
   ```
5. **Pull a single file or module folder**:
   ```powershell
   node .agents/skills/jira-pull/scripts/pull.mjs --rebuild-index --only src/app/tabs/overview
   ```

## Options

- `--dry-run`: Show which local files would be added, updated, or skipped without writing to disk.
- `--commit <ISSUE-KEY>`: Pull only `[FILE]` issues linked to a specific `[COMMIT]` task.
- `--only <prefix-or-path>`: Pull only files matching the path prefix.
- `--rebuild-index`: Query all `code-sync-file` Jira issues directly instead of trusting cached `[MANIFEST]`.
- `--no-backup`: Skip backing up overwritten local files into `.jira-sync-backup/`.

## Safety & Validation

- Before overwriting any local file that differs from Jira, the existing local copy is saved to `.jira-sync-backup/<timestamp>/<relPath>` (gitignored).
- Verifies safe relative paths (prevents writing outside workspace root) and prints `ADDED`, `UPDATED`, and `UNCHANGED` counts.
