---
name: new-branch
description: Creates and pushes a fresh git branch for a new task, named <base>-<user>-<task-slug>-<YY-MM-DD>, across one or several repos or submodules. Use when the user wants to start a new task, ticket or feature on a new branch, or asks to create a branch from prod, uat or another base.
---

# New branch

Example: "start a task on recruitment ticket status changes" from `prod` gives
`prod-devd-ticket-recrt-status-chgs-26-12-05`, created from `origin/prod`.

All git work goes through the script. `<skill>` is the folder holding this file.
Run it from inside the project: `node <skill>/scripts/new-branch.mjs <command>`

## Parameters

| Parameter   | Rule |
|-------------|------|
| base        | Always ask if the user did not state it. Never assume `prod`. |
| description | Ask if missing. |
| user        | Optional. Defaults to the saved tag (`set-user <tag>` saves it). If none is saved, ask once and save it. |
| date        | Optional. `YY-MM-DD`, defaults to today. |
| repos       | Optional. If not given, infer them (step 2). |

## Workflow

1. **List repos**: `repos --base <base>`.
2. **Infer repos** when the user named none: search the codebase for the feature in the description and pick the repos that would need edits. Include `.` (the root repo) only if root files must change.
3. **Build the slug** from the description, 2 to 5 hyphenated lowercase words:
   - Lead with the main area or service (`ticket`).
   - Shorten long words and keep them readable: recruitment `recrt`, changes `chgs`, notification `notif`, status stays `status`.
   - "recruitment ticket status changes" gives `ticket-recrt-status-chgs`.
4. **Plan** (read only): `plan --base <base> --slug <slug> --repos ticket,user`
5. **Confirm**: show the branch name, the base, each repo with a one-line reason, and any uncommitted files. State that it will be pushed. Wait for the user's OK, and apply any edits by planning again.
6. **Uncommitted changes**: for each affected repo the user must choose. Never choose for them.
   - `stash`: stash them (including untracked files), then switch. Not restored automatically.
   - `carry`: take them onto the new branch.
   - `worktree`: leave the checkout alone and create the branch in a sibling `<root>-worktrees/` folder.
   - or drop the repo from `--repos`.

   Pass choices as `--dirty ticket=stash,user=worktree`.
7. **Create**: same arguments with `create`. It branches with `--no-track` and runs `git push -u` to the same-named remote branch.
8. **Report** per repo: created, pushed, upstream, previous branch, and any stash label or worktree path.

## Exit codes

- `2`: blocked, nothing was changed in any repo. Show the blockers and ask how to proceed.
- `3`: partly done. Report exactly which repos were created or pushed and each error. Do not delete branches, force push or pop stashes without being asked.

## Rules

- Do not replace the script with hand-typed `git checkout -b <name> origin/<base>`: that sets the base as upstream, so a later push can land on it.
- One base per run. For a prod and uat pair, run twice with the same slug and date.
- If the branch already exists, ask for a different slug. Never overwrite it.
