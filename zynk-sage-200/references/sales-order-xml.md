# Sage 200 Sales Order XML — Full Reference

Source: https://docs.zynk.com/workflow/developers/sage-200/sales-order-xml.html

## RecordOperation (Insert / Update)
Attribute on `<SalesOrder>` element. Also `SalesOrderItemsOperation` at order level.

**Item-level RecordOperation values:** `Insert`, `Update`, `Delete`, `Upsert`

```xml
<SalesOrder RecordOperation="Update" SalesOrderItemsOperation="Update">
  <SalesOrderNumber>12345</SalesOrderNumber>
  <SalesOrderItems>
    <Item RecordOperation="Insert">
      <Sku>PROD01</Sku>
      <QtyOrdered>1</QtyOrdered>
      <UnitPrice>9.99</UnitPrice>
    </Item>
  </SalesOrderItems>
</SalesOrder>
```

## CustomerOnHoldProcess Options
- `AsSage` — fail if customer is on hold (default)
- `OrderOnHold` — place order on hold
- `Ignore` — import regardless

## Order Detail Fields
| XML Field | Sage Label | Notes |
|-----------|-----------|-------|
| `Id` | — | External ID for duplicate prevention |
| `AccountReference` | A/C Ref | 8 chars max; or use `CustomerId` |
| `DefaultWarehouse` | Supply from | string 20 |
| `SalesOrderNumber` | Order no | int 30; only used with Manual Order Numbering enabled |
| `SalesOrderDate` | Document date | ISO 8601 datetime |
| `SalesOrderType` | Type | `ProductInvoice` (default), `SopReturn`, `SopQuote`, `SopProforma` |
| `RequestedDeliveryDate` | Date requested | ISO 8601 |
| `PromisedDeliveryDate` | Date promised | ISO 8601 |
| `CustomerOrderNumber` | Customer order no | string 30 |
| `Currency` | — | ISO 4217 e.g. `GBP` |
| `Status` | Status | `Live`, `OnHold`, `Dispute`, `Cancelled` |
| `VatInclusive` | — | `true`/`false` |
| `GlobalTaxCode` | Tax code | int |
| `TakenBy` | Name | string 30 |
| `NetValueDiscount` | Discount | double |
| `NetValueDiscountPercent` | Discount % | double |
| `ForeignRate` | Rate | double |
| `PaymentRef` | Method | triggers payment-with-order |
| `PaymentAmount` | Payment | double |
| `InvoiceDate` | — | Used when Auto Print Invoice is on |

## Item Types
| Type value | Description |
|-----------|-------------|
| `Stock` | Standard stock item (default) |
| `NonStock` | Non-stock item |
| `Miscellaneous` | Miscellaneous item |
| `Service` | Service line |
| `FreeText` | Free text line |
| `ChargeLine` | Additional charge (must exist in Sage) |
| `CommentLine` | Comment line only |

## Standard Item Fields
| XML Field | Required | Notes |
|-----------|----------|-------|
| `Sku` | Required (or Barcode) | string 30 |
| `QtyOrdered` | Required | double |
| `UnitPrice` | Optional | defaults from Sage |
| `TaxCode` | Optional | int |
| `Location` | Optional | warehouse name |
| `Description` | Optional | defaults to product name |
| `UnitDiscountAmount` | Optional | double |
| `UnitDiscountPercentage` | Optional | double |
| `FulfilmentMethod` | Optional | `From Stock`, `Supplier Via Stock`, `Direct To Customer` |
| `NominalCode` | Optional | int |
| `CostCentre` | Optional | string 3 |
| `Department` | Optional | string 3 |

## Service Item Fields (Type=Service)
`Sku`, `UnitPrice`, `QtyOrdered` all Required.

## FreeText Item Fields (Type=FreeText)
`Text` (or `Description`) Required; `UnitPrice`, `QtyOrdered` Required.
`Confirmation`: `GoodsDespatched`, `ServiceFreeText`, `NoConfirmation`

## ChargeLine Fields (Type=ChargeLine)
`Sku` = charge code (must exist in Sage). `Name`. `UnitPrice` Required.

## CommentLine Fields (Type=CommentLine)
`Text` Required. `ShowOnDocs`, `ShowOnPickingList` boolean optional.

## Analysis Codes (order-level or item-level)
```xml
<AnalysisCodes>
  <AnalysisCode>
    <Name>Customer Type</Name>   <!-- must match Field Label in Sage -->
    <Value>A</Value>
  </AnalysisCode>
</AnalysisCodes>
```

## Delivery Address Fields
`SalesOrderDeliveryAddress` child elements: `Company`, `Title`, `Forename`, `Surname`,
`Address1`–`Address4`, `Town`, `County`, `Postcode`, `Country` (ISO2), `ContactName`, `Telephone`, `Email`.

If `Address1` is blank, Zynk falls back to customer's default delivery address, then invoice address.

## Full Sample
```xml
<?xml version="1.0" encoding="utf-8"?>
<Company xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
         xmlns:xsd="http://www.w3.org/2001/XMLSchema">
  <SalesOrders>
    <SalesOrder>
      <Id>EXT-ORD-001</Id>
      <AccountReference>CUST001</AccountReference>
      <SalesOrderDate>2024-01-15T00:00:00</SalesOrderDate>
      <CustomerOrderNumber>PO-9876</CustomerOrderNumber>
      <CustomerOnHoldProcess>Ignore</CustomerOnHoldProcess>
      <VatInclusive>false</VatInclusive>
      <SalesOrderDeliveryAddress>
        <Company>Acme Ltd</Company>
        <Address1>1 High Street</Address1>
        <Town>London</Town>
        <Postcode>EC1A 1BB</Postcode>
        <Country>GB</Country>
      </SalesOrderDeliveryAddress>
      <SalesOrderItems>
        <Item>
          <Type>Stock</Type>
          <Sku>PROD001</Sku>
          <QtyOrdered>3</QtyOrdered>
          <UnitPrice>49.99</UnitPrice>
          <TaxCode>1</TaxCode>
        </Item>
        <Item>
          <Type>ChargeLine</Type>
          <Sku>CARRIAGE</Sku>
          <Name>Carriage Charge</Name>
          <UnitPrice>5.00</UnitPrice>
          <TaxCode>1</TaxCode>
        </Item>
      </SalesOrderItems>
    </SalesOrder>
  </SalesOrders>
</Company>
```
