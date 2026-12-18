---
name: new-branch
description: Create and push a task branch or worktree in one or many repos/submodules. Use when starting a new task, ticket or feature, or branching from prod, uat etc.
---

# New branch

Name: `<base>-<user>-<slug>-<YY-MM-DD>`, e.g. `prod-devd-ticket-recrt-status-chgs-26-12-05`.

All git work goes through the script (`<skill>` = this folder), run inside the project:
`node <skill>/scripts/new-branch.mjs <command>`

## Settings

Run `config` first. It shows each value and its source.

| Key | Default | Meaning |
| --- | --- | --- |
| user | none | name abbreviation; offer `suggestedUsers` |
| base | prod | branch to start from |
| mode | branch | `branch` switches the checkout; `worktree` leaves it and creates a sibling folder |
| remote | origin | |
| worktreeDir | `../<root>-worktrees` | |
| confirm | always | `never` skips the confirm step |

If `setupNeeded`, show all values at once, ask what to change and where to save, then:
`config --scope user|project key=value ...`
Suggest `user` scope for user and confirm, `project` for the rest. Project overrides user. Save every value shown (omit an unchanged worktreeDir) so setup is not repeated.

A value given in a request (`--base`, `--mode`, ...) applies to that run only; save it only if asked.

## Workflow

1. **Repos**: if none were named, run `repos`, search the code for the feature and pick those needing edits (`.` = root, only if root files change). Ask for the task description if missing.
2. **Slug**: 2 to 5 lowercase words, main area first, long words shortened: "recruitment ticket status changes" → `ticket-recrt-status-chgs`.
3. **Plan** (read only): `plan --slug <slug> --repos ticket,user`
4. **Confirm every time**, unless `confirm=never` or the user said not to ask: branch, base, mode, each repo with a short reason, worktree paths, uncommitted files, and that it will be pushed. Apply changes by planning again.
5. **Uncommitted changes** (branch mode): the user picks per repo, even when not confirming: `--dirty ticket=stash,user=worktree`
   - `stash`: includes untracked files; not restored automatically.
   - `carry`: take them to the new branch.
   - `worktree`: keep the checkout, branch in a worktree.
   - or drop the repo.
6. **Create**: same arguments with `create`. All repos are fetched before any branch is created.
7. **Report** per repo: created, pushed, upstream, previous branch, stash label, worktree path.

Worktrees mirror the project layout; submodules not selected stay empty in the root worktree.

## Exit codes

- `2`: blocked, no branch created. Show blockers and ask.
- `3`: partly done. Report what was created/pushed and each error. Do not delete branches, force push or pop stashes unasked.

## Rules

- Never replace the script with `git checkout -b <name> origin/<base>`: it sets the base as upstream.
- One base per run. For prod and uat, run twice with the same slug and date.
- If the branch exists, ask for another slug.
