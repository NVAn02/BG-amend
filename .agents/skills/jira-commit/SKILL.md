---
name: jira-commit
description: >-
  Commit and push changed, selected, or all repository files to Jira using a
  structured [MANIFEST] -> [MODULE] -> [FILE] -> [COMMIT] hierarchy so code can
  be copied manually or pulled automatically. Use when the user asks to commit,
  push, upload, or sync code files to Jira.
---

# Jira Commit Skill

Pushes local repository files to Jira, organizing them scientifically into:
- `[MANIFEST]` root repository index (`jira-sync-manifest.json` attachment + summary)
- `[MODULE]` Epics/Tasks grouping files by folder/module
- `[FILE]` Tasks holding exact file contents (inline `codeBlock` or chunked `[PART i/N]` comments + attachment for large/binary files)
- `[COMMIT]` Tasks summarizing each push and linking directly to every changed `[FILE]` task

## Workflow

1. **Preview first (recommended)** with `--dry-run` to confirm which files will be added/updated/skipped:
   ```powershell
   node .agents/skills/jira-commit/scripts/commit.mjs --diff --dry-run
   ```
2. **Push only changed files vs Jira Manifest** (works even if changes are already committed to local git):
   ```powershell
   node .agents/skills/jira-commit/scripts/commit.mjs --diff -m "feat: update overview tab"
   ```
3. **Push only uncommitted git changes (`git status`)**:
   ```powershell
   node .agents/skills/jira-commit/scripts/commit.mjs --changed -m "wip: overview fields"
   ```
4. **Push specific files or folders**:
   ```powershell
   node .agents/skills/jira-commit/scripts/commit.mjs --files src/app/tabs/overview src/components/ui/SectionCard.jsx -m "sync overview"
   ```
5. **Initial full repository sync (`--all`)**:
   ```powershell
   node .agents/skills/jira-commit/scripts/commit.mjs --all -m "chore: initial codebase sync"
   ```

## Options

- `--diff`: Compare all tracked local files against Jira `[MANIFEST]` SHA-256 (default mode).
- `--changed`: Use `git status --porcelain` to push only uncommitted local edits/deletions.
- `--files <paths...>`: Push specific files or directories (comma or space separated).
- `--all`: Force check/sync across all tracked files (`--force` re-uploads even unchanged files).
- `-m, --message <msg>`: Commit message recorded on `[COMMIT]` task and file history comments.
- `--attach <auto|always|never>`: Control file attachment uploads (`auto` attaches files > 22KB or binary).
- `--dry-run`: Print planned operations without modifying Jira.

## Validation

- Confirm the command outputs the created `[COMMIT]` issue key and updated `[MANIFEST]` issue key.
- If a file exceeds `limits.maxInlineChars` in [`.jira-sync.json`](../../../.jira-sync.json), verify it prints `chunked` + attachment upload succeeded.
