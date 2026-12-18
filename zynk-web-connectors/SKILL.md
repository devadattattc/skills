---
name: zynk-web-connectors
description: 'Zynk web and network connector tasks. Use for: making HTTP requests (REST API calls, GET/POST), sending emails (SMTP/POP3), transferring files (SFTP, FTP, File Transfer), uploading/downloading from Amazon S3, encrypting/decrypting with PGP, displaying UI messages and logging, and using Developer utility tasks. Covers task configuration, authentication patterns, and common integration workflows involving external APIs and network resources.'
argument-hint: 'Describe what you want to do (e.g. "POST transformed XML to a REST API and handle the response", "download files from SFTP and process them", "send an error report by email")'
---

# Zynk — Web, Network & Utility Connectors

## When to Use
- Making REST API calls (GET, POST, PUT, PATCH, DELETE)
- Sending emails (notifications, error reports, integration reports)
- Transferring files to/from remote servers (SFTP, FTP, HTTP download)
- Uploading/downloading files from Amazon S3
- Encrypting or decrypting files with PGP
- Displaying messages or logging info to the Zynk UI
- Using Developer utility tasks (ping, URL check, etc.)

Docs home — Web: https://docs.zynk.com/workflow/documentation/web/index.html  
Docs home — Other: https://docs.zynk.com/workflow/documentation/other/index.html

---

## HTTP Connector
The primary connector for calling REST APIs and web endpoints.

Docs: https://docs.zynk.com/workflow/documentation/http/index.html

| Task | What It Does | Docs |
|------|-------------|------|
| HTTP Task | Make an HTTP request (GET, POST, PUT, PATCH, DELETE) | [link](https://docs.zynk.com/workflow/documentation/http/http-task.html) |
| Web Automation | Automate browser interactions with a web page | [link](https://docs.zynk.com/workflow/documentation/http/web-automation.html) |

FAQ: https://docs.zynk.com/workflow/documentation/http/faq.html

### HTTP Task — Key Configuration
- **Method** — GET, POST, PUT, PATCH, DELETE
- **URL** — the endpoint (can use `@{variableName}` for dynamic URLs)
- **Input File** — file to send as the request body (for POST/PUT)
- **Output File** — where to save the response body
- **Headers** — add `Authorization`, `Content-Type`, `Accept`, etc.
- **Authentication** — Basic Auth, Bearer Token, API Key (via headers)

### Common HTTP Patterns

**Pattern: GET list of records → transform → import**
```
1. [HTTP Task GET]        → fetch JSON/XML from API → output to file
2. [JSON to XML]          → convert JSON response to XML (if needed)
3. [XSLT Transform]       → reshape to Sage/target XML
4. [Import Task]          → import to Sage or other system
```

**Pattern: POST result back to API (callback)**
```
1. [XSLT Transform]       → build JSON/XML payload from import result
2. [XML to JSON]          → convert to JSON (if API expects JSON)
3. [HTTP Task POST]       → POST payload to callback URL
```

**Pattern: Paginated API**
```
Set Variable: @{page} = 1
Loop:
  HTTP Task GET → /api/orders?page=@{page}
  If XML Contains → check for records
    True: process records, increment @{page}, continue loop
    False: Stop Repeater (no more pages)
```

**Authorization header examples:**
```
Bearer Token:   Authorization = Bearer @{token}
Basic Auth:     Authorization = Basic [base64(user:pass)]
API Key:        X-Api-Key = @{apiKey}
```

**Content-Type for JSON POST:**
```
Content-Type: application/json
```

---

## Email Connector
Send notifications, error reports, or integration summaries by email.

Docs: https://docs.zynk.com/workflow/documentation/email/index.html

| Task | What It Does | Docs |
|------|-------------|------|
| Send Email | Send an email via SMTP | [link](https://docs.zynk.com/workflow/documentation/email/send-email.html) |
| Send Integration Report | Send a formatted Zynk integration summary email | [link](https://docs.zynk.com/workflow/documentation/email/send-integration-report.html) |
| Email Repeater | Iterate over emails in a mailbox (via POP3) | [link](https://docs.zynk.com/workflow/documentation/email/email-repeater.html) |
| If Email Exists | Branch based on whether emails are in the mailbox | [link](https://docs.zynk.com/workflow/documentation/email/if-email-exists.html) |

### Connections
- **SMTP** — for sending emails: https://docs.zynk.com/workflow/documentation/email/smtp-connection.html
- **POP3** — for reading emails: https://docs.zynk.com/workflow/documentation/email/pop3-connection.html

### Email Error Notification Pattern
```
[Main workflow tasks]
  ↓ (On Failure Task on critical tasks)
[Send Email]
  To: admin@company.com
  Subject: "Zynk workflow failed: @{WorkflowName}"
  Body: include error details / attach fail XML
```

**Best practice:** Use **Send Integration Report** at the end of an import workflow — it automatically summarises successes, failures, and warnings from all import tasks in the run.

---

## File Transfer Connector
The recommended connector for SFTP/FTP operations (preferred over legacy FTP/SFTP connectors).

Docs: https://docs.zynk.com/workflow/documentation/file-transfer/index.html  
Connection: https://docs.zynk.com/workflow/documentation/file-transfer/connection.html

| Task | What It Does | Docs |
|------|-------------|------|
| Download Remote File | Download a file from the remote server | [link](https://docs.zynk.com/workflow/documentation/file-transfer/download-remote-file.html) |
| Upload Remote File | Upload a file to the remote server | [link](https://docs.zynk.com/workflow/documentation/file-transfer/upload-remote-file.html) |
| List Remote Files | List files on the remote server matching a pattern | [link](https://docs.zynk.com/workflow/documentation/file-transfer/list-remote-files.html) |
| Remote File Repeater | Iterate over remote files, processing each one | [link](https://docs.zynk.com/workflow/documentation/file-transfer/remote-file-repeater.html) |
| Delete Remote File | Delete a file from the remote server | [link](https://docs.zynk.com/workflow/documentation/file-transfer/delete-remote-file.html) |
| Rename Remote File | Rename a file on the remote server | [link](https://docs.zynk.com/workflow/documentation/file-transfer/rename-remote-file.html) |
| Synchronise Directory | Sync a local folder with a remote folder | [link](https://docs.zynk.com/workflow/documentation/file-transfer/synchronise-directory.html) |

### SFTP Intake Pattern
```
Remote File Repeater (remote path: /incoming/, mask: *.xml)
  ├── [Download Remote File]   → save locally
  ├── [XSLT Transform]         → reshape XML
  ├── [Sage Import Task]       → import records
  ├── [Rename Remote File]     → mark as processed (.done)
  └── [Send Email on failure]  → notify on error
```

---

## Legacy FTP / SFTP Connectors
Use **File Transfer** connector above unless you need legacy-specific features.

### FTP (Legacy)
Docs: https://docs.zynk.com/workflow/documentation/ftp/index.html  
Connection: https://docs.zynk.com/workflow/documentation/ftp/connection.html

| Task | Docs |
|------|------|
| Download Files from FTP | [link](https://docs.zynk.com/workflow/documentation/ftp/download-files-from-ftp.html) |
| Upload Files to FTP | [link](https://docs.zynk.com/workflow/documentation/ftp/uploading-files-to-ftp.html) |
| List Files from FTP | [link](https://docs.zynk.com/workflow/documentation/ftp/list-files-from-ftp.html) |
| Delete File from FTP | [link](https://docs.zynk.com/workflow/documentation/ftp/delete-file-from-ftp.html) |
| Renaming Files with FTP | [link](https://docs.zynk.com/workflow/documentation/ftp/renaming-files-with-ftp.html) |
| FTP Repeater | [link](https://docs.zynk.com/workflow/documentation/ftp/ftp-repeater.html) |

### SFTP (Legacy)
Docs: https://docs.zynk.com/workflow/documentation/sftp/index.html  
Connection: https://docs.zynk.com/workflow/documentation/sftp/connection.html

| Task | Docs |
|------|------|
| Download Files from SFTP | [link](https://docs.zynk.com/workflow/documentation/sftp/download-files-from-sftp.html) |
| Importing Files with SFTP | [link](https://docs.zynk.com/workflow/documentation/sftp/importing-files-with-sftp.html) |
| Listing Files with SFTP | [link](https://docs.zynk.com/workflow/documentation/sftp/listing-files-with-sftp.html) |
| Renaming File with SFTP | [link](https://docs.zynk.com/workflow/documentation/sftp/renaming-file-with-sftp.html) |
| Delete File from SFTP | [link](https://docs.zynk.com/workflow/documentation/sftp/delete-file-from-sftp.html) |
| SFTP Repeater | [link](https://docs.zynk.com/workflow/documentation/sftp/sftp-repeater.html) |

---

## Amazon S3 Connector
Upload/download files from Amazon S3 buckets.

Docs: https://docs.zynk.com/workflow/documentation/amazon-s3/index.html  
Connection: https://docs.zynk.com/workflow/documentation/amazon-s3/connection.html

| Task | What It Does | Docs |
|------|-------------|------|
| Upload File | Upload a local file to S3 | [link](https://docs.zynk.com/workflow/documentation/amazon-s3/upload-file.html) |
| Download File | Download a file from S3 | [link](https://docs.zynk.com/workflow/documentation/amazon-s3/download-file.html) |
| Download File List | Download a listing of files in an S3 bucket | [link](https://docs.zynk.com/workflow/documentation/amazon-s3/download-file-list.html) |
| Create Bucket | Create a new S3 bucket | [link](https://docs.zynk.com/workflow/documentation/amazon-s3/create-bucket.html) |

---

## PGP Connector
Encrypt or decrypt files using PGP keys.

Docs: https://docs.zynk.com/workflow/documentation/pgp/index.html  
Connection: https://docs.zynk.com/workflow/documentation/pgp/connection.html

| Task | What It Does | Docs |
|------|-------------|------|
| Encrypt File | Encrypt a file using the recipient's PGP public key | [link](https://docs.zynk.com/workflow/documentation/pgp/encrypt-file.html) |
| Decrypt File | Decrypt a PGP-encrypted file using the private key | [link](https://docs.zynk.com/workflow/documentation/pgp/decrypt-file.html) |

**Typical pattern (receive encrypted file):**
```
1. [Download from SFTP]    → download .pgp file
2. [Decrypt File]          → decrypt to plaintext/XML
3. [XSLT Transform]        → reshape data
4. [Import Task]           → import to Sage
```

---

## User Interface Tasks
Display messages or log info in the Zynk UI during workflow execution.

Docs: https://docs.zynk.com/workflow/documentation/user-interface/index.html

| Task | What It Does | Docs |
|------|-------------|------|
| Log Info Message | Write a message to the Zynk log (visible in workflow run log) | [link](https://docs.zynk.com/workflow/documentation/user-interface/log-info-message.html) |
| Message Box | Display a pop-up message box (use only for interactive/manual workflows) | [link](https://docs.zynk.com/workflow/documentation/user-interface/message-box.html) |
| Input Box | Prompt the user for input (interactive workflows only) | [link](https://docs.zynk.com/workflow/documentation/user-interface/input-box.html) |
| Display Last Result | Output the last task's result to the log | [link](https://docs.zynk.com/workflow/documentation/user-interface/display-last-result.html) |

**Use Log Info Message** liberally for progress logging in automated workflows. Avoid Message Box and Input Box in scheduled/automated workflows — they pause execution waiting for user input.

---

## SMS Connector

| Task | What It Does | Docs |
|------|-------------|------|
| Send SMS | Send an SMS message | [link](https://docs.zynk.com/workflow/documentation/sms/send-sms.html) |

---

## Developer Utility Tasks

Docs: https://docs.zynk.com/workflow/documentation/developer/index.html

| Task | What It Does | Docs |
|------|-------------|------|
| Ping Host | Check if a host is reachable | [link](https://docs.zynk.com/workflow/documentation/developer/ping-host.html) |
| Check URL String | Validate that a URL string is well-formed | [link](https://docs.zynk.com/workflow/documentation/developer/check-url-string.html) |
| Validate Resource | Check that a resource (file, URL) exists and is accessible | [link](https://docs.zynk.com/workflow/documentation/developer/validate-resource.html) |
| Link Checker | Scan a file/document for broken links | [link](https://docs.zynk.com/workflow/documentation/developer/link-checker.html) |
| Line of Code Counter | Count lines of code in a project | [link](https://docs.zynk.com/workflow/documentation/developer/line-of-code-counter.html) |

---

## ChatGPT Connector
Use OpenAI API within Zynk workflows.

Docs: https://docs.zynk.com/workflow/documentation/chat-gpt/index.html  
Connection: https://docs.zynk.com/workflow/documentation/chat-gpt/connection.html

| Task | What It Does | Docs |
|------|-------------|------|
| Chat Completion | Send a prompt and receive a text completion | [link](https://docs.zynk.com/workflow/documentation/chat-gpt/chat-completion.html) |
| Speech to Text | Transcribe audio to text | [link](https://docs.zynk.com/workflow/documentation/chat-gpt/speech-to-text.html) |

---

## Other Connectors (Quick Reference)

| Connector | Use For | Docs |
|-----------|---------|------|
| **Capture Expense** | Export/update expense transactions | [link](https://docs.zynk.com/workflow/documentation/capture-expense/index.html) |
| **GitHub** | Import files from a GitHub repository | [link](https://docs.zynk.com/workflow/documentation/github/index.html) |
| **Inventory Planner** | Export/update purchase orders | [link](https://docs.zynk.com/workflow/documentation/inventory-planner/index.html) |
| **JobAdder** | Export timesheets | [link](https://docs.zynk.com/workflow/documentation/jobadder/index.html) |
| **MyMobileWorkers** | Export jobs/routes, import customers/items | [link](https://docs.zynk.com/workflow/documentation/mymobileworkers/index.html) |
| **VIES** | Verify EU VAT tax numbers | [link](https://docs.zynk.com/workflow/documentation/vies/index.html) |
| **Virtualstock** | Orders, products, acknowledgements | [link](https://docs.zynk.com/workflow/documentation/virtualstock/index.html) |
| **WordPress** | Export/import posts, pages, users | [link](https://docs.zynk.com/workflow/documentation/wordpress/index.html) |
| **Yooz** | Export files/orgs, import feedback/POs/master data | [link](https://docs.zynk.com/workflow/documentation/yooz/index.html) |
| **Zahara** | Export/import invoices, POs, suppliers, products | [link](https://docs.zynk.com/workflow/documentation/zahara/index.html) |
| **Zenoti** | Export centers, sales, stock | [link](https://docs.zynk.com/workflow/documentation/zenoti/index.html) |

---

## Connector Selection Guide

| Scenario | Use |
|---------|-----|
| Call a REST API (GET/POST) | HTTP Task |
| Download file from SFTP | File Transfer → Download Remote File |
| Process all files on SFTP | File Transfer → Remote File Repeater |
| Upload result to S3 | Amazon S3 → Upload File |
| Send error notification | Email → Send Email |
| Send workflow summary | Email → Send Integration Report |
| Decrypt incoming PGP file | PGP → Decrypt File |
| Log progress to Zynk UI | User Interface → Log Info Message |
| Verify host is reachable | Developer → Ping Host |

Sample workflows: https://github.com/zynksoftware/samples/tree/master/Workflow%20Samples
