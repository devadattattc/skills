# Agent skills

Reusable agent skills for Git workflows and Zynk integrations.

## Requirements

- Node.js 22.20 or later

## Install

Browse the available skills interactively:

```sh
npx skills add devadattattc/skills
```

Install one skill:

```sh
npx skills add devadattattc/skills --skill zynk-sage-200
```

Install every skill:

```sh
npx skills add devadattattc/skills --all
```

Add `-g` for a user-wide installation or `-a <agent>` to target a specific
agent. The [`skills` CLI documentation](https://www.npmjs.com/package/skills)
lists the supported agents and other options.

## Available skills

| Skill | Purpose |
| --- | --- |
| `new-branch` | Create and push consistently named task branches or worktrees across one or more repositories. |
| `zynk-workflow-basics` | Design Zynk workflows, control flow, variables, schedules, mappings, and error handling. |
| `zynk-file-database-connectors` | Work with Zynk file formats, transformations, file operations, and database connectors. |
| `zynk-web-connectors` | Use Zynk HTTP, email, file-transfer, S3, PGP, and related network connectors. |
| `zynk-sage-200` | Build and debug Zynk integrations with Sage 200, including XML mappings and workflow patterns. |

## Verify locally

List the skills exactly as the installer discovers them:

```sh
npx skills add . --list
```

Each skill is stored at `skills/<skill-name>/SKILL.md`, the standard repository
layout recognized by the `skills` CLI.

## Disclaimer

This is an independent project and is not affiliated with or endorsed by Zynk
Software or Sage. Product names and trademarks belong to their respective
owners.
