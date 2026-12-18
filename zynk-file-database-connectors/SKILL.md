---
name: zynk-file-database-connectors
description: 'Zynk file and database connector tasks. Use for: reading/writing CSV, JSON, XML, Excel, and PDF files; transforming data with XSLT; file system operations (copy, move, delete, zip, split, merge); and querying databases via SQL Server, SQLite, ODBC, or OLEDB. Covers task configuration, common patterns, XSLT transform usage, and how file/database connectors fit into integration workflows.'
argument-hint: 'Describe what you want to do (e.g. "convert JSON to XML and import to Sage", "query SQL Server and output CSV", "split a large XML file and process each record")'
---

# Zynk — File & Database Connectors

## When to Use
- Reading, writing, or transforming files (CSV, JSON, XML, Excel)
- Running XSLT transforms to convert between data formats
- File system operations: copy, move, delete, split, merge, zip/unzip
- Querying or writing to a database (SQL Server, SQLite, ODBC, OLEDB)
- Iterating over file contents with repeaters

Docs home — Files: https://docs.zynk.com/workflow/documentation/files/index.html  
Docs home — Database: https://docs.zynk.com/workflow/documentation/database/index.html

---

## File Connectors

### JSON Connector
Convert between JSON and XML for use in XSLT transforms or Sage imports.

| Task | What It Does | Docs |
|------|-------------|------|
| Converting JSON to XML | Converts a JSON file to Zynk's XML representation | [link](https://docs.zynk.com/workflow/documentation/json/converting-json-to-xml.html) |
| Converting XML to JSON | Converts XML back to JSON (e.g. to POST to an API) | [link](https://docs.zynk.com/workflow/documentation/json/converting-xml-to-json.html) |

**Typical JSON integration pattern:**
```
1. [HTTP GET]              → fetch JSON from API → save to file
2. [JSON to XML]           → convert to Zynk XML
3. [XSLT Transform]        → reshape to Sage 200 / target XML format
4. [Sage Import Task]      → import to Sage
5. [XML to JSON]           → convert result back to JSON
6. [HTTP POST]             → callback to source system
```

Tutorial: https://docs.zynk.com/workflow/tutorials/file-operations/json-to-xml.html

---

### XML and XSLT Connector
The core tool for data transformation in Zynk.

| Task | What It Does | Docs |
|------|-------------|------|
| XSLT Transform | Apply an XSLT stylesheet to an XML input file | [link](https://docs.zynk.com/workflow/documentation/xml-and-xslt/xslt-transform.html) |
| XML Repeater | Iterate over XML nodes (like a for-each loop over records) | [link](https://docs.zynk.com/workflow/documentation/xml-and-xslt/xml-repeater.html) |
| Splitting XML Files | Split one XML file into multiple smaller files | [link](https://docs.zynk.com/workflow/documentation/xml-and-xslt/splitting-xml-files.html) |
| Splitting and Repeating | Split XML and process each chunk in a sub-workflow | [link](https://docs.zynk.com/workflow/documentation/xml-and-xslt/splitting-and-repeating-over-xml-files.html) |
| Merging XML Files | Combine multiple XML files into one | [link](https://docs.zynk.com/workflow/documentation/xml-and-xslt/merging-xml-files.html) |
| List and Merge XML Files | Find and merge XML files matching a pattern | [link](https://docs.zynk.com/workflow/documentation/xml-and-xslt/list-and-merge-xml-files.html) |
| If XML Contains | Branch based on whether XML contains a specific node/value | [link](https://docs.zynk.com/workflow/documentation/xml-and-xslt/if-xml-contains.html) |
| Selecting a Value from XML | Extract a single value from XML using XPath | [link](https://docs.zynk.com/workflow/documentation/xml-and-xslt/selecting-a-value-from-an-xml-file.html) |
| Converting XML to CSV | Export XML data as a CSV file | [link](https://docs.zynk.com/workflow/documentation/xml-and-xslt/converting-xml-to-csv.html) |

XSLT Functions reference: https://docs.zynk.com/workflow/documentation/xml-and-xslt/xslt-functions/index.html  
FAQ: https://docs.zynk.com/workflow/documentation/xml-and-xslt/faq.html  
Tutorial: https://docs.zynk.com/workflow/tutorials/file-operations/using-xml-library.html

#### XSLT Transform — Key Configuration
- **Input File** — the XML (or converted JSON/CSV) to transform
- **XSLT File** — path to your `.xslt` stylesheet
- **Output File** — where the transformed XML is written
- Zynk uses XSLT 1.0; use `<xsl:stylesheet version="1.0">`

#### Common XSLT Patterns

**Standard stylesheet header:**
```xslt
<?xml version="1.0" encoding="utf-8"?>
<xsl:stylesheet version="1.0"
  xmlns:xsl="http://www.w3.org/1999/XSL/Transform">
  <xsl:output method="xml" indent="yes" encoding="utf-8"/>

  <xsl:template match="/">
    <Company xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
             xmlns:xsd="http://www.w3.org/2001/XMLSchema">
      <!-- output elements here -->
    </Company>
  </xsl:template>
</xsl:stylesheet>
```

**Loop over records:**
```xslt
<xsl:for-each select="//record">
  <Item>
    <Code><xsl:value-of select="code"/></Code>
    <Qty><xsl:value-of select="qty"/></Qty>
  </Item>
</xsl:for-each>
```

**Null/empty guard:**
```xslt
<xsl:if test="normalize-space(fieldName) != ''">
  <SageField><xsl:value-of select="fieldName"/></SageField>
</xsl:if>
```

**Conditional value mapping:**
```xslt
<TransactionType>
  <xsl:choose>
    <xsl:when test="type = 'OUT'">WriteOff</xsl:when>
    <xsl:when test="type = 'IN'">MovementIn</xsl:when>
    <xsl:otherwise>MovementIn</xsl:otherwise>
  </xsl:choose>
</TransactionType>
```

**Date format conversion (dd/MM/yyyy → ISO 8601):**
```xslt
<xsl:variable name="d" select="substring-before(dateField,'/')"/>
<xsl:variable name="rest" select="substring-after(dateField,'/')"/>
<xsl:variable name="m" select="substring-before($rest,'/')"/>
<xsl:variable name="y" select="substring-after($rest,'/')"/>
<Date><xsl:value-of select="concat($y,'-',$m,'-',$d,'T00:00:00')"/></Date>
```

---

### CSV Connector

| Task | What It Does | Docs |
|------|-------------|------|
| CSV Repeater | Iterate over rows in a CSV file | [link](https://docs.zynk.com/workflow/documentation/csv/csv-repeater.html) |
| Converting CSV to XML | Convert a CSV file to XML for use in transforms | [link](https://docs.zynk.com/workflow/documentation/csv/converting-csv-to-xml.html) |

**Note:** For exporting XML to CSV, use the **XML to CSV** task in the XML and XSLT connector.

---

### Excel Connector

| Task | What It Does | Docs |
|------|-------------|------|
| Excel to CSV | Convert an Excel file to CSV | [link](https://docs.zynk.com/workflow/documentation/excel/excel-to-csv.html) |
| Excel to XML | Convert an Excel file to XML | [link](https://docs.zynk.com/workflow/documentation/excel/excel-to-xml.html) |
| Excel Repeater Task | Iterate over rows in an Excel sheet | [link](https://docs.zynk.com/workflow/documentation/excel/excel-repeater-task.html) |

**Typical Excel intake pattern:**
```
1. [Excel to XML]         → convert .xlsx to XML
2. [XSLT Transform]       → reshape to target format (e.g. Sage import XML)
3. [Import Task]          → import to Sage / other system
```

---

### File Connector
General-purpose file system operations.

| Task | What It Does | Docs |
|------|-------------|------|
| Copy File | Copy a file to another path | [link](https://docs.zynk.com/workflow/documentation/file/copy-file.html) |
| Move File | Move (rename/relocate) a file | [link](https://docs.zynk.com/workflow/documentation/file/move-file.html) |
| Delete File | Delete a file | [link](https://docs.zynk.com/workflow/documentation/file/delete-file.html) |
| File Repeater | Iterate over files matching a pattern in a folder | [link](https://docs.zynk.com/workflow/documentation/file/file-repeater.html) |
| If File Exists | Branch based on whether a file exists | [link](https://docs.zynk.com/workflow/documentation/file/if-file-exists.html) |
| List Files | Get a list of files matching a pattern | [link](https://docs.zynk.com/workflow/documentation/file/list-files.html) |
| Find and Replace Text | Replace text content in a file | [link](https://docs.zynk.com/workflow/documentation/file/find-and-replace-text.html) |
| Remove Characters | Strip specific characters from file content | [link](https://docs.zynk.com/workflow/documentation/file/remove-characters.html) |
| Zip Files | Compress files into a zip archive | [link](https://docs.zynk.com/workflow/documentation/file/zip-files.html) |
| Unzip Files | Extract a zip archive | [link](https://docs.zynk.com/workflow/documentation/file/unzip-files.html) |
| Archive Workflow Data | Move old workflow data files to an archive folder | [link](https://docs.zynk.com/workflow/documentation/file/archive-workflow-data.html) |

**File Repeater pattern** — process each file in a folder:
```
File Repeater (folder: C:\Imports\Pending\, mask: *.json)
  └── [Process each file: convert, import, move to Processed\]
```

---

### File Helpers Connector
Converts fixed-width or delimited flat files to/from XML using FileHelpers library definitions.

| Task | What It Does | Docs |
|------|-------------|------|
| Basic Converter | Convert a simple flat file to/from XML | [link](https://docs.zynk.com/workflow/documentation/filehelpers/basic-converter.html) |
| Master Detail Converter | Convert a master/detail flat file structure | [link](https://docs.zynk.com/workflow/documentation/filehelpers/master-detail-converter.html) |

---

### HTML Connector

| Task | What It Does | Docs |
|------|-------------|------|
| Converting HTML to XML | Parse HTML and convert to XML for processing | [link](https://docs.zynk.com/workflow/documentation/html/html-to-xml.html) |

---

### PDF Connector

| Task | What It Does | Docs |
|------|-------------|------|
| HTML to PDF | Generate a PDF from an HTML template | [link](https://docs.zynk.com/workflow/documentation/pdf/html-to-pdf.html) |
| Adding an Overlay to PDF | Add a watermark or overlay image to a PDF | [link](https://docs.zynk.com/workflow/documentation/pdf/pdf-overlay.html) |

---

### EDIFACT D96A Connector

| Task | What It Does | Docs |
|------|-------------|------|
| EDIFACT D96A to XML | Convert EDIFACT messages to XML | [link](https://docs.zynk.com/workflow/documentation/edifact-d96a/edifact-d96a-to-xml.html) |
| XML to EDIFACT D96A | Convert XML to EDIFACT message format | [link](https://docs.zynk.com/workflow/documentation/edifact-d96a/xml-to-edifact-d96a.html) |

---

## Database Connectors

All four database connectors follow the same task pattern — only the connection type and driver differ.

### Choosing a Database Connector
| Connector | Use When | Docs |
|-----------|---------|------|
| **SQL Server** | Connecting to Microsoft SQL Server | [link](https://docs.zynk.com/workflow/documentation/sql-server/index.html) |
| **SQLite** | Using a local lightweight SQLite database file | [link](https://docs.zynk.com/workflow/documentation/sqlite/index.html) |
| **ODBC** | Connecting via an ODBC driver (any ODBC-compatible DB) | [link](https://docs.zynk.com/workflow/documentation/odbc/index.html) |
| **OLEDB** | Connecting via an OLEDB provider (Access, Excel, etc.) | [link](https://docs.zynk.com/workflow/documentation/oledb/index.html) |

### Common Database Tasks (all connectors)

| Task | What It Does | SQL Server | SQLite | ODBC | OLEDB |
|------|-------------|-----------|--------|------|-------|
| **Execute Query** | Run a non-SELECT query (INSERT/UPDATE/DELETE/DDL) | [link](https://docs.zynk.com/workflow/documentation/sql-server/execute-query.html) | [link](https://docs.zynk.com/workflow/documentation/sqlite/execute-query.html) | [link](https://docs.zynk.com/workflow/documentation/odbc/execute-query.html) | [link](https://docs.zynk.com/workflow/documentation/oledb/execute-query.html) |
| **Execute Scalar Query** | Run a query and return a single value | [link](https://docs.zynk.com/workflow/documentation/sql-server/execute-scalar-query.html) | [link](https://docs.zynk.com/workflow/documentation/sqlite/execute-scalar-query.html) | [link](https://docs.zynk.com/workflow/documentation/odbc/execute-scalar-query.html) | [link](https://docs.zynk.com/workflow/documentation/oledb/execute-scalar-query.html) |
| **Execute Select Query** | Run a SELECT and output results as XML | [link](https://docs.zynk.com/workflow/documentation/sql-server/execute-select-query.html) | [link](https://docs.zynk.com/workflow/documentation/sqlite/execute-select-query.html) | [link](https://docs.zynk.com/workflow/documentation/odbc/execute-select-query.html) | [link](https://docs.zynk.com/workflow/documentation/oledb/execute-select-query.html) |
| **Repeater** | Iterate over query result rows | [MS SQL Repeater](https://docs.zynk.com/workflow/documentation/sql-server/ms-sql-repeater.html) | [SQLite Repeater](https://docs.zynk.com/workflow/documentation/sqlite/sqlite-repeater.html) | [ODBC Repeater](https://docs.zynk.com/workflow/documentation/odbc/odbc-repeater.html) | [OLEDB Repeater](https://docs.zynk.com/workflow/documentation/oledb/oledb-repeater.html) |

### SQL Server Connection
Docs: https://docs.zynk.com/workflow/documentation/sql-server/connection.html

### Database Workflow Patterns

**Pattern: Fetch pending records and process each one**
```
1. [Execute Select Query]   → SELECT records WHERE status='pending' → output XML
2. [XSLT Transform]         → convert to Sage/target XML
3. [Import Task]            → import records
4. [Execute Query]          → UPDATE records SET status='imported'
```

**Pattern: Store a single value in a variable**
```
1. [Execute Scalar Query]   → SELECT MAX(id) FROM orders
   Set output to variable: @{lastOrderId}
2. [HTTP GET]               → fetch orders since @{lastOrderId}
```

**Pattern: Row-by-row processing with Repeater**
```
MS SQL Repeater (query: SELECT * FROM PendingOrders)
  └── [Process each row: transform, import, update status]
```

---

## Quick Connector Selection Guide

| Scenario | Use |
|---------|-----|
| External API returns JSON | JSON to XML → XSLT Transform |
| Incoming data is CSV/Excel | CSV Repeater or Excel to XML → XSLT |
| Need to reshape XML structure | XSLT Transform |
| Process each file in a folder | File Repeater |
| Process each row in XML | XML Repeater |
| Fetch from a database | Execute Select Query or DB Repeater |
| Update a database record | Execute Query |
| Get a single value from DB | Execute Scalar Query |
| Combine multiple XML files | Merging XML Files |
| Process large XML in chunks | Splitting and Repeating Over XML |
| Output a report as PDF | HTML to PDF |

Database tutorials: https://docs.zynk.com/workflow/tutorials/database/index.html
