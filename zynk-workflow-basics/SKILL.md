---
name: zynk-workflow-basics
description: 'Core Zynk Workflow concepts and control-flow tasks. Use for: understanding how workflows are structured, configuring connections and variables, working with mappings and truth records, caching, schedules, and building control-flow logic using Zynk Core tasks (If/Else, Switch, Container, Set Variable, Stop Workflow, etc.). Also covers common task settings (Break on Failure, On Failure Task, etc.) and general workflow design principles.'
argument-hint: 'Describe what you want to build or understand (e.g. "set up variables and connections for a new workflow" or "branch on a condition and stop on failure")'
---

# Zynk Workflow — Core Concepts & Control Flow

## When to Use
- Setting up a new workflow from scratch (connections, variables, schedules)
- Designing control-flow logic (If/Else, Switch, Container, repeaters)
- Working with Zynk Core utility tasks (Set Variable, Start Workflow, Set Error Flag, etc.)
- Understanding mappings, truth records, and caching for deduplication
- Configuring common task settings (Break on Failure, On Failure Task, etc.)
- Understanding how schedules, storage, and Zynk Objects work

Docs home: https://docs.zynk.com/workflow/documentation/overview/index.html

---

## How Zynk Works

A **workflow** is a series of **tasks** executed in sequence. Tasks can be:
- **Actions** — do something (transform, import, send email, etc.)
- **Control flow** — branch, loop, stop, or start sub-workflows
- **Containers** — group tasks so they run together or share settings

Workflows are configured in the Zynk desktop application and can be run manually, on a schedule, or triggered by other workflows.

---

## Core Concepts

### Connections
Connections store credentials/configuration for external systems (databases, APIs, Sage, etc.).
- Defined once, referenced by any task in any workflow
- Managed via **Connector Manager**
- Docs: https://docs.zynk.com/workflow/documentation/overview/working-with-connections.html
- Connector Manager: https://docs.zynk.com/workflow/documentation/overview/connector-manager.html

### Variables
Variables store dynamic values during workflow execution.
- **Workflow-level** — scoped to a single workflow run
- Referenced in task settings using `@{variableName}` syntax
- Set using the **Set Variable** task
- Docs: https://docs.zynk.com/workflow/documentation/overview/variables.html

**Common uses:**
- Store the path of a file produced by a previous task
- Store a date/timestamp for file naming or API filters
- Store a count or status flag for branching logic

### Mappings
Mappings maintain a cross-reference table between external IDs and Zynk/Sage IDs.
- Used to avoid re-importing records or to look up existing Sage IDs
- Created with **Upsert Mappings**; checked with **If Mapping Exists**
- Docs: https://docs.zynk.com/workflow/documentation/overview/mappings.html

### Truth Records
Truth records track which records have been successfully imported.
- Each record has a unique `<Id>` (from the external system)
- Zynk stores successfully imported IDs — prevents duplicate imports on re-runs
- Tasks: Insert, Update, Delete, Export, Upsert Truth Records; If Truth Record Exists
- Docs: https://docs.zynk.com/workflow/documentation/zynk-core/upsert-truth-records.html

**Pattern:**
```
1. Check: If Truth Record Exists → skip if already imported
2. Import record to Sage (or other system)
3. On success: Insert Truth Record (mark as done)
```

### Caching
Caching stores frequently looked-up data in memory to avoid repeated API/DB calls.
- Import Cache Records task: loads data into cache at workflow start
- Use `zynk:` cache functions inside XSLT to look up cached values
- Docs: https://docs.zynk.com/workflow/documentation/overview/caching.html
- XSLT Cache Functions: https://docs.zynk.com/workflow/documentation/xml-and-xslt/xslt-functions/index.html

### Schedules
Schedules control when workflows run automatically.
- **Workflow Schedule** — set on a specific workflow
- **Global Schedule** — applies across multiple workflows
- Docs: https://docs.zynk.com/workflow/documentation/overview/schedules/workflow-schedule.html

### Storage
Zynk uses the workflow's local data folder for intermediate files (transformed XML, logs, etc.).
- Default location: within the workflow's `.wkf` directory
- Archive Workflow Data task cleans up old files
- Docs: https://docs.zynk.com/workflow/documentation/overview/storage.html

### Zynk Objects
Zynk Objects are reusable configurations (file paths, values) that can be set as static values, variables, or expressions.
- Docs: https://docs.zynk.com/workflow/documentation/overview/zynk-objects.html

---

## Common Task Settings
Every Zynk task has these settings — understand them before configuring any task.

| Setting | What It Does | Docs |
|---------|-------------|------|
| **Task Name** | Display name in the workflow editor | [link](https://docs.zynk.com/workflow/documentation/further-information/common-task-settings.html#task-name) |
| **Enabled** | Toggle task on/off without removing it | [link](https://docs.zynk.com/workflow/documentation/further-information/common-task-settings.html#enabled) |
| **Break on Failure** | Stop the workflow if this task fails | [link](https://docs.zynk.com/workflow/documentation/further-information/common-task-settings.html#break-on-failure) |
| **On Failure Task** | Task to jump to when this task fails | [link](https://docs.zynk.com/workflow/documentation/further-information/common-task-settings.html#on-failure-task) |
| **Can Resume From Failure** | Allow workflow to resume from this task on retry | [link](https://docs.zynk.com/workflow/documentation/further-information/common-task-settings.html#can-resume-from-failure) |
| **Log Debug Message** | Output extra debug info to log | [link](https://docs.zynk.com/workflow/documentation/further-information/common-task-settings.html#log-debug-message) |
| **Last Ran** | Timestamp of last successful run | [link](https://docs.zynk.com/workflow/documentation/further-information/common-task-settings.html#last-ran) |
| **Last Result** | Output/status from last run | [link](https://docs.zynk.com/workflow/documentation/further-information/common-task-settings.html#last-result) |

Docs: https://docs.zynk.com/workflow/documentation/further-information/common-task-settings.html

---

## Zynk Core — Control Flow Tasks

### Container Task
Groups child tasks so they run as a unit. Useful for:
- Sharing a connection across multiple tasks
- Applying a single Break on Failure to a block of tasks
- Docs: https://docs.zynk.com/workflow/documentation/zynk-core/container-task.html

### If Input Contains / If Input Equals
Branch based on the content or value of a file or variable.
- **If Input Contains** — checks whether input text contains a string
- **If Input Equals** — checks for an exact match
- Docs (Contains): https://docs.zynk.com/workflow/documentation/zynk-core/if-input-contains.html
- Docs (Equals): https://docs.zynk.com/workflow/documentation/zynk-core/if-input-equals.html

### If Mapping Exists
Branches depending on whether a mapping ID exists in the mappings table.
- Docs: https://docs.zynk.com/workflow/documentation/zynk-core/if-mapping-exists.html

### If Truth Record Exists
Branches depending on whether a record has already been imported (by ID).
- Docs: https://docs.zynk.com/workflow/documentation/zynk-core/if-truth-record-exists.html

### Else Task
Runs when a preceding `If` condition is false. Must immediately follow its `If` task.
- Docs: https://docs.zynk.com/workflow/documentation/zynk-core/else-task.html

### Switch Task
Multi-branch logic — routes to different task groups based on a value.
- Docs: https://docs.zynk.com/workflow/documentation/zynk-core/switch-task.html

### Set Variable
Assigns a value to a workflow variable. Accepts static text, expressions, or output from previous tasks.
- Docs: https://docs.zynk.com/workflow/documentation/zynk-core/set-variable.html

### Set Error Flag
Manually flags the workflow as having an error without stopping it.
- Useful for marking a partial failure while allowing remaining tasks to continue
- Docs: https://docs.zynk.com/workflow/documentation/zynk-core/set-error-flag.html

### Stop Workflow
Immediately ends workflow execution. Can be set to succeed or fail.
- Docs: https://docs.zynk.com/workflow/documentation/zynk-core/stop-workflow.html

### Stop Repeater
Exits the current repeater loop early (like `break` in code).
- Docs: https://docs.zynk.com/workflow/documentation/zynk-core/stop-repeater.html

### Start Workflow
Triggers another Zynk workflow from within the current one.
- Docs: https://docs.zynk.com/workflow/documentation/zynk-core/start-workflow.html

### Start Process
Launches an external process/executable.
- Docs: https://docs.zynk.com/workflow/documentation/zynk-core/start-process.html

### Auto Mapper
Automatically maps fields between two XML schemas based on matching field names.
- Docs: https://docs.zynk.com/workflow/documentation/zynk-core/auto-mapper.html

### Razor Template
Generates output using a Razor (C#) template. Alternative to XSLT for text/HTML generation.
- Docs: https://docs.zynk.com/workflow/documentation/zynk-core/razor-template.html

### Upsert Mappings
Creates or updates entries in the Zynk mappings table (cross-reference between external ID and local ID).
- Docs: https://docs.zynk.com/workflow/documentation/zynk-core/upsert-mappings.html

### Truth Record Tasks
| Task | Purpose |
|------|---------|
| Insert Truth Record | Mark a record as successfully imported |
| Update Truth Record | Update metadata on an existing truth record |
| Delete Truth Record | Remove a truth record (allow re-import) |
| Export Truth Records | Export truth records to XML for inspection |
| Upsert Truth Records | Insert or update truth records in bulk |

Docs: https://docs.zynk.com/workflow/documentation/zynk-core/index.html

### Create Backup
Creates a backup of a file or directory.
- Docs: https://docs.zynk.com/workflow/documentation/zynk-core/create-backup.html

### Check Internet Connection
Verifies internet connectivity before attempting network operations.
- Docs: https://docs.zynk.com/workflow/documentation/zynk-core/check-internet-connection.html

---

## Workflow Design Patterns

### Pattern: Linear ETL (Extract → Transform → Load)
```
1. [Fetch data]          → HTTP GET, SQL query, file download
2. [Transform]           → XSLT Transform (JSON/XML → target XML)
3. [Import/Export]       → Sage 200 import, HTTP POST, DB insert
4. [Handle result]       → Parse success/fail XML, update source
5. [Notify/Archive]      → Send email, archive files
```

### Pattern: Conditional Skip (Deduplication)
```
1. If Truth Record Exists (by external ID)
   → True: skip (record already imported)
   → False: proceed to import
2. [Import record]
3. Insert Truth Record (on success)
```

### Pattern: Multi-Step with Error Recovery
```
1. Container Task (Break on Failure = true)
   ├── Step A
   ├── Step B
   └── Step C
   On Failure Task → [Send Error Email]
2. [Continue safe tasks outside container]
```

### Pattern: Sub-Workflow Orchestration
```
Main Workflow:
├── Start Workflow → "Fetch Orders"
├── Start Workflow → "Transform Orders"
└── Start Workflow → "Import Orders"
```
Use for large integrations — keeps each workflow focused and independently testable.

---

## Error Handling Best Practices
- Set **Break on Failure = true** on critical tasks; leave it off for optional steps
- Use **On Failure Task** to route to a cleanup or notification task on failure
- Use **Set Error Flag** to mark partial failures without stopping the whole workflow
- Always include a **Send Email** (or log) task at the end to report errors
- Use **Can Resume From Failure** on long-running workflows so they can be retried from the failure point

---

## Further Information

| Topic | URL |
|-------|-----|
| Common Task Settings | https://docs.zynk.com/workflow/documentation/further-information/common-task-settings.html |
| System Requirements | https://docs.zynk.com/workflow/documentation/further-information/system-requirements.html |
| Permissions / Scheduler | https://docs.zynk.com/workflow/documentation/further-information/scheduler-permissions.html |
| What Gets Installed | https://docs.zynk.com/workflow/documentation/further-information/what-gets-installed.html |
| Features & Benefits | https://docs.zynk.com/workflow/documentation/further-information/features-and-benefits.html |
| Changelog | https://docs.zynk.com/workflow/documentation/further-information/changelog.html |
| Technical Support | https://docs.zynk.com/workflow/documentation/further-information/technical-support.html |
