---
name: zynk-sage-200
description: 'Build, design, and debug Zynk Workflow integrations with Sage 200. Use for: writing XSLT transforms (JSON→XML or XML→XML) targeting Sage 200 schemas, planning Zynk workflow task sequences, importing/exporting sales orders, stock transactions (MovementIn/WriteOff/Transfer/GoodsOut), GDN/GRN despatch notes, stock records (products), customers, and purchase orders. Covers XML field mapping, Id-based duplicate prevention, RecordOperation patterns, XSLT best practices, and Zynk workflow step design.'
argument-hint: 'Describe what you want to build or fix (e.g. "XSLT to convert SAM JSON stock out events to Sage 200 stock transactions")'
---

# Zynk Workflow — Sage 200 Integration

## When to Use
- Writing or debugging XSLT transforms that produce Sage 200 XML
- Designing Zynk workflow step sequences (task order, branching, error handling)
- Mapping external system fields (JSON/XML) to Sage 200 XML schema fields
- Importing or exporting: Sales Orders, Stock Transactions, GDN/GRN, Stock Records, Customers, Purchase Orders
- Understanding which Sage 200 XML fields are required vs optional

---

## Zynk Core Concepts

### XML Root Structure
Every Zynk XML file follows this pattern:
```xml
<?xml version="1.0" encoding="utf-8"?>
<Company xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
         xmlns:xsd="http://www.w3.org/2001/XMLSchema">
  <!-- collection element, e.g. <SalesOrders>, <StockTransactions>, <Products> -->
</Company>
```

### Duplicate Prevention — The `Id` Field
Every importable record supports an `<Id>` field:
- Populate with the **external system's unique ID**
- Zynk stores successfully imported Ids in an internal truth table
- Prevents re-importing the same record if the workflow re-runs
- Also used to match records during updates (e.g. find a SalesOrder by Id)

### RecordOperation (Insert / Update / Upsert)
- Default is **Insert** when not specified
- Set `RecordOperation="Update"` on the element to update an existing record
- Set `RecordOperation="Upsert"` to insert-or-update (where supported)
- For Sales Order items: also set `SalesOrderItemsOperation="Update"` at the order level

---

## Workflow Design Patterns

### Pattern: API → Transform → Import → Callback
Used for SAM-to-Sage sync, HubSpot-to-Sage, etc.

```
1. [HTTP GET / SQL Query]       → fetch pending records (JSON or XML)
2. [XSLT Transform]             → convert to Sage 200 XML format
3. [Sage 200 Import task]       → import into Sage (captures success/fail XML)
4. [XSLT Transform (response)]  → extract import result IDs
5. [HTTP POST / SQL Update]     → update source system with sync status
6. [Email / Log]                → report failures
```

**Key Zynk tasks for each step:**
| Step | Zynk Task |
|------|-----------|
| REST API call | `HTTP GET / HTTP POST` (REST Connector) |
| SQL fetch | `Execute Scalar / Execute Reader` (SQL Connector) |
| JSON→XML | `XSLT Transform` (pass JSON through XSLT 1.0 with `json:` namespace) |
| XML→XML | `XSLT Transform` |
| Import to Sage 200 | `Import [Stock Transactions / Sales Orders / Products / GDN]` |
| Export from Sage 200 | `Export [Sales Orders / Stock Records / Customers]` |
| File routing | `File Copy`, `Rename File`, `Archive File` |
| Loop / branch | `If / Else`, `Loop` |

### Pattern: Export from Sage → Transform → Push to External
```
1. [Sage 200 Export task]       → produces XML file
2. [XSLT Transform]             → convert Sage XML to external format (JSON/CSV/XML)
3. [HTTP POST / FTP Upload]     → push to external system
4. [Archive / Cleanup]          → move processed files
```

### Error Handling Best Practice
- Use the **success** and **fail** output paths from import tasks
- XSLT-transform the fail output to extract `<Id>` and error reason
- POST failures back to the source system or write to an error log
- Archive both success and fail XML for debugging

---

## XSLT Guidelines

### JSON Input via Zynk
Zynk passes JSON through its XSLT engine wrapped in a pseudo-XML structure. Use `zynk:` or direct element paths. Always test with a sample input file.

### Common XSLT Patterns

**Null / missing field guard:**
```xslt
<xsl:if test="normalize-space(fieldName) != ''">
  <SageField><xsl:value-of select="fieldName"/></SageField>
</xsl:if>
```

**Date formatting (ISO 8601 required by Sage):**
Sage expects `yyyy-MM-ddTHH:mm:ss`. If source has `dd/MM/yyyy`:
```xslt
<!-- Split and reassemble -->
<xsl:variable name="d" select="substring-before(dateField,'/')"/>
<xsl:variable name="m" select="substring-before(substring-after(dateField,'/'),'/')"/>
<xsl:variable name="y" select="substring-after(substring-after(dateField,'/'),'/')"/>
<Date><xsl:value-of select="concat($y,'-',$m,'-',$d,'T00:00:00')"/></Date>
```

**Conditional type mapping:**
```xslt
<StockTransactionType>
  <xsl:choose>
    <xsl:when test="transactionType = 'OUT'">WriteOff</xsl:when>
    <xsl:when test="transactionType = 'TRANSFER'">Transfer</xsl:when>
    <xsl:otherwise>MovementIn</xsl:otherwise>
  </xsl:choose>
</StockTransactionType>
```

**Loop over array items:**
```xslt
<xsl:for-each select="items/item">
  <Item>
    <Sku><xsl:value-of select="sku"/></Sku>
    <QtyOrdered><xsl:value-of select="quantity"/></QtyOrdered>
    <UnitPrice><xsl:value-of select="unitPrice"/></UnitPrice>
  </Item>
</xsl:for-each>
```

---

## Quick Schema Reference

### Sales Order — Minimum Required
```xml
<SalesOrders>
  <SalesOrder>
    <Id>EXT-12345</Id>                          <!-- duplicate prevention -->
    <AccountReference>CUST001</AccountReference> <!-- or <CustomerId> -->
    <SalesOrderDate>2024-01-15T00:00:00</SalesOrderDate>
    <SalesOrderDeliveryAddress>
      <Address1>1 High Street</Address1>
      <Town>London</Town>
      <Postcode>EC1A 1BB</Postcode>
      <Country>GB</Country>
    </SalesOrderDeliveryAddress>
    <SalesOrderItems>
      <Item>
        <Sku>PROD001</Sku>
        <QtyOrdered>2</QtyOrdered>
        <UnitPrice>50.00</UnitPrice>
      </Item>
    </SalesOrderItems>
  </SalesOrder>
</SalesOrders>
```
Key optional fields: `CustomerOrderNumber`, `SalesOrderType` (ProductInvoice/SopReturn/SopQuote), `Status` (Live/OnHold/Dispute/Cancelled), `VatInclusive`, `GlobalTaxCode`, `CustomerOnHoldProcess`.
→ [Full Sales Order reference](./references/sales-order-xml.md)

---

### Stock Transaction — Minimum Required per Type
```xml
<StockTransactions>
  <StockTransaction>
    <Id>EXT-TX-001</Id>
    <StockTransactionType>MovementIn</StockTransactionType>  <!-- or WriteOff / Transfer / GoodsOut -->
    <StockCode>PROD001</StockCode>
    <Qty>5</Qty>
    <Location>HOME</Location>                 <!-- required for all types -->
    <!-- WriteOff also needs: <ReasonCode>DAMAGED</ReasonCode> -->
    <!-- Transfer needs: <TransferFrom><Warehouse>HOME</Warehouse></TransferFrom>
                         <TransferTo><Warehouse>FACTORY</Warehouse></TransferTo> -->
    <!-- GoodsOut needs: <SourceAreaReference>CUST001</SourceAreaReference>
                          <SalesPrice>25.00</SalesPrice> -->
  </StockTransaction>
</StockTransactions>
```
→ [Full Stock Transaction reference](./references/stock-transaction-xml.md)

---

### GDN — Goods Despatch Note
```xml
<DespatchNotes>
  <DespatchNote>
    <Id>DESP-001</Id>
    <OrderNumber>0000001579</OrderNumber>       <!-- or <CustomerOrderNumber> -->
    <GoodsNotes>
      <GoodsNote>
        <Type>GoodsDespatchedNote</Type>        <!-- must be this exact value -->
        <Date>2024-01-15T00:00:00</Date>
        <Sku>PROD001</Sku>
        <Quantity>3</Quantity>
      </GoodsNote>
    </GoodsNotes>
  </DespatchNote>
</DespatchNotes>
```
Tip: omit `<GoodsNotes>` entirely to auto-despatch all allocated items on the order.
→ [Full GDN/GRN reference](./references/gdn-grn-xml.md)

---

### Stock Record (Product) — Minimum Required
```xml
<Products>
  <Product>
    <Sku>PROD001</Sku>
    <Name>Test Product</Name>
    <SalePrice>100.00</SalePrice>
    <TaxCode>1</TaxCode>
    <UnitOfSale>Each</UnitOfSale>
  </Product>
</Products>
```
→ [Full Stock Record / Customer / Purchase Order reference](./references/stock-record-customer-xml.md)

---

### Customer — Minimum Required
```xml
<Customers>
  <Customer>
    <Id>EXT-CUST-001</Id>
    <AccountReference>JOE001</AccountReference>
    <CompanyName>Acme Ltd</CompanyName>
    <CustomerInvoiceAddress>
      <Address1>1 High Street</Address1>
      <Town>London</Town>
      <Postcode>EC1A 1BB</Postcode>
      <Country>GB</Country>
    </CustomerInvoiceAddress>
  </Customer>
</Customers>
```

---

## Common Pitfalls

| Pitfall | Fix |
|---------|-----|
| Duplicate records imported | Always populate `<Id>` with external system ID; enable duplicate prevention on task |
| Customer on hold blocks order | Set `<CustomerOnHoldProcess>Ignore</CustomerOnHoldProcess>` if needed |
| Order status not progressing | Use task settings to auto-allocate/despatch/invoice after import |
| Wrong date format | Sage requires ISO 8601: `yyyy-MM-ddTHH:mm:ss` |
| Country code rejected | Use ISO 3166-1 alpha-2 (e.g. `GB`, not `United Kingdom`) |
| Stock transaction type mismatch | Only use `GoodsOut` for adjustments tied to sales — use `MovementIn`/`WriteOff` otherwise |
| Analysis codes not setting | Value must already exist in Sage unless "Enter Free Text" is enabled |
| XSLT transform empty output | Check for namespace mismatch; Zynk 3.x may require specific JSON wrapper path |

---

## Reference Files
- [Sales Order XML (full)](./references/sales-order-xml.md)
- [Stock Transaction XML (full)](./references/stock-transaction-xml.md)
- [GDN / GRN XML (full)](./references/gdn-grn-xml.md)
- [Stock Record, Customer, Purchase Order XML](./references/stock-record-customer-xml.md)

## Official Docs
- [Sage 200 XML overview](https://docs.zynk.com/workflow/developers/sage-200/)
- [Sales Order XML](https://docs.zynk.com/workflow/developers/sage-200/sales-order-xml.html)
- [Stock Transaction XML](https://docs.zynk.com/workflow/developers/sage-200/stock-transaction-xml.html)
- [GDN XML](https://docs.zynk.com/workflow/developers/sage-200/gdn-xml.html)
- [GRN XML](https://docs.zynk.com/workflow/developers/sage-200/grn-xml.html)
- [Stock Record XML](https://docs.zynk.com/workflow/developers/sage-200/stock-record-xml.html)
- [Customer XML](https://docs.zynk.com/workflow/developers/sage-200/customer-xml.html)
- [Purchase Order XML](https://docs.zynk.com/workflow/developers/sage-200/purchase-order-xml.html)
- [Update Sales Order XML](https://docs.zynk.com/workflow/developers/sage-200/update-sales-order-xml.html)
