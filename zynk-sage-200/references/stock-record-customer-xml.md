# Sage 200 Stock Record, Customer & Purchase Order XML — Reference

---

## Stock Record (Product) XML
Source: https://docs.zynk.com/workflow/developers/sage-200/stock-record-xml.html

Zynk tasks: **Import Stock Records**, **Export Stock Records**

### Details Tab Fields
| XML Field | Required | Notes |
|-----------|----------|-------|
| `Sku` | **Required** | Product code, string 30 |
| `Name` | Optional | string 60 |
| `GroupCode` | Optional | Product group code; created if not exists |
| `GroupName` | Optional | Description for new group |
| `ItemType` | Optional | `Stock` (default), `NonStock`, `Miscellaneous` |
| `Status` | Optional | `1` = Active, `0` = Inactive |
| `SalePrice` | Optional | double |
| `UnitOfSale` | Optional | string 20; requires "Use multiple units" on product group |
| `TaxCode` | Optional | int |
| `StandardCostPrice` | Optional | Average buying price |
| `Description` | Optional | Long description |
| `UseDescriptionOnDocs` | Optional | bool |
| `Manufacturer` | Optional | string 40 |
| `ManufacturerPartNo` | Optional | string 40 |
| `FulfilmentMethod` | Optional | `FromStock`, `FromSupplier`, `DirectToCustomer` |

### Analysis Tab (Nominal Codes & Analysis Codes)
```xml
<AnalysisCodes>
  <AnalysisCode><Name>Sync with Website</Name><Value>true</Value></AnalysisCode>
</AnalysisCodes>
<StockNominal><Code>13103</Code></StockNominal>
<RevenueNominal><Code>31100</Code><CostCentre>SAL</CostCentre><Department>VAL</Department></RevenueNominal>
<UnitWeight>12</UnitWeight>
```

### Locations Tab (Warehouses & Bins)
```xml
<Locations>
  <Location>
    <Name>HOME</Name>
    <ReorderLevel>10</ReorderLevel>
    <MinimumLevel>0</MinimumLevel>
    <MaximumLevel>1000</MaximumLevel>
    <Bins>
      <Bin>
        <Name>Bin A</Name>
        <AllocationPriority>8</AllocationPriority>
      </Bin>
    </Bins>
  </Location>
</Locations>
```

### Suppliers Tab
```xml
<ProductSuppliers>
  <ProductSupplier>
    <AccountReference>SUP001</AccountReference>
    <SupplierStockCode>S-PROD001</SupplierStockCode>
    <LeadTime>3</LeadTime>
    <LeadTimeUnit>EnumTimeUnitDay</LeadTimeUnit>  <!-- Day/Week/Month/Year -->
    <ListPrice>60</ListPrice>
    <Preferred>true</Preferred>
  </ProductSupplier>
</ProductSuppliers>
```

### Full Sample
```xml
<?xml version="1.0"?>
<Company xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
         xmlns:xsd="http://www.w3.org/2001/XMLSchema">
  <Products>
    <Product>
      <Sku>PROD001</Sku>
      <Name>Test Product</Name>
      <GroupCode>GENERAL</GroupCode>
      <ItemType>Stock</ItemType>
      <Status>1</Status>
      <SalePrice>99.99</SalePrice>
      <UnitOfSale>Each</UnitOfSale>
      <TaxCode>1</TaxCode>
      <StandardCostPrice>50.00</StandardCostPrice>
      <Locations>
        <Location>
          <Name>HOME</Name>
          <ReorderLevel>5</ReorderLevel>
        </Location>
      </Locations>
    </Product>
  </Products>
</Company>
```

---

## Customer XML
Source: https://docs.zynk.com/workflow/developers/sage-200/customer-xml.html

Zynk tasks: **Import Customers**, **Export Customers**

### Company Tab
| XML Field | Required | Notes |
|-----------|----------|-------|
| `Id` | Optional | External ID; used by sales order `CustomerId` |
| `AccountReference` | Optional* | 8 chars; *required unless auto-generate enabled |
| `CompanyName` | Optional | Defaults to Title+Forename+Surname |
| `ShortName` | Optional | 8 chars |
| `CreditLimit` | Optional | double; defaults 0 |
| `Currency` | Optional | ISO 3-letter; only set on creation |
| `AccountOnHold` | Optional | bool |

### CustomerInvoiceAddress (default contact + billing address)
Child elements: `Title`, `Forename`, `Middlename`, `Surname`, `Company`,
`Address1`–`Address4`, `Town`, `County`, `Postcode`, `Country` (ISO2),
`Telephone`, `Mobile`, `Fax`, `Email`, `Website`

### Trading Tab
| XML Field | Notes |
|-----------|-------|
| `TaxCode` | Default tax code |
| `OverrideTaxCode` | bool — use as SOP default |
| `VatNumber` | string 30 |
| `NominalCode` | Default nominal code |
| `CostCentre` | string 30 |
| `Department` | string 30 |
| `OrderPriority` | single letter e.g. `A` |

### Payment Tab
| XML Field | Notes |
|-----------|-------|
| `AccountType` | `OpenItem`, `BalanceForward`, `AutoAllocation` |
| `SettlementDiscount` | double |
| `SettlementDays` | int |
| `PaymentTermsDays` | int |
| `PaymentTermsBasis` | `PaymentDueFromDocumentDate`, `PaymentDueFromCalendarMonth`, etc. |

### Pricing Tab
| XML Field | Notes |
|-----------|-------|
| `DiscountGroupReference` | Discount group name |
| `PriceListReference` | Price band name |
| `OrderValueDiscountReference` | Order value discount name |

### Delivery Addresses
```xml
<DeliveryAddresses>
  <Contact>
    <Id>5230</Id>
    <Description>Main Warehouse</Description>
    <Company>Acme Ltd</Company>
    <Address1>1 Industrial Way</Address1>
    <Town>Manchester</Town>
    <Postcode>M1 1AA</Postcode>
    <Country>GB</Country>
  </Contact>
</DeliveryAddresses>
```
Matched by `UniqueId` > `Id` > `Description`.

### Full Sample
```xml
<?xml version="1.0"?>
<Company xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
         xmlns:xsd="http://www.w3.org/2001/XMLSchema">
  <Customers>
    <Customer>
      <Id>EXT-CUST-001</Id>
      <AccountReference>ACM001</AccountReference>
      <CompanyName>Acme Ltd</CompanyName>
      <CreditLimit>5000</CreditLimit>
      <Currency>GBP</Currency>
      <CustomerInvoiceAddress>
        <Company>Acme Ltd</Company>
        <Address1>1 High Street</Address1>
        <Town>London</Town>
        <Postcode>EC1A 1BB</Postcode>
        <Country>GB</Country>
        <Telephone>0207 000 0000</Telephone>
        <Email>accounts@acme.com</Email>
      </CustomerInvoiceAddress>
      <TaxCode>1</TaxCode>
      <VatNumber>GB123456789</VatNumber>
      <PaymentTermsDays>30</PaymentTermsDays>
      <PaymentTermsBasis>PaymentDueFromDocumentDate</PaymentTermsBasis>
      <TermsAgreed>true</TermsAgreed>
    </Customer>
  </Customers>
</Company>
```

---

## Purchase Order XML
Source: https://docs.zynk.com/workflow/developers/sage-200/purchase-order-xml.html

Zynk tasks: **Import Purchase Orders**, **Export Purchase Orders**

### Key Fields
| XML Field | Required | Notes |
|-----------|----------|-------|
| `Id` | Optional | External ID for duplicate prevention |
| `AccountReference` | **Required** | Purchase Ledger supplier A/C ref |
| `PurchaseOrderDate` | Optional | ISO 8601; defaults to current date |
| `RequestedDeliveryDate` | Optional | ISO 8601 |
| `SupplierOrderNumber` | Optional | Supplier's reference |

### Purchase Order Items
```xml
<PurchaseOrderItems>
  <Item>
    <Sku>PROD001</Sku>
    <QtyOrdered>10</QtyOrdered>
    <UnitPrice>45.00</UnitPrice>
    <TaxCode>1</TaxCode>
    <Location>HOME</Location>
  </Item>
</PurchaseOrderItems>
```

### Minimal Sample
```xml
<?xml version="1.0" encoding="utf-8"?>
<Company xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
         xmlns:xsd="http://www.w3.org/2001/XMLSchema">
  <PurchaseOrders>
    <PurchaseOrder>
      <Id>EXT-PO-001</Id>
      <AccountReference>SUP001</AccountReference>
      <PurchaseOrderDate>2024-01-15T00:00:00</PurchaseOrderDate>
      <PurchaseOrderItems>
        <Item>
          <Sku>PROD001</Sku>
          <QtyOrdered>10</QtyOrdered>
          <UnitPrice>45.00</UnitPrice>
        </Item>
      </PurchaseOrderItems>
    </PurchaseOrder>
  </PurchaseOrders>
</Company>
```

## Update Sales Order XML
Source: https://docs.zynk.com/workflow/developers/sage-200/update-sales-order-xml.html

Use `RecordOperation="Update"` at the `<SalesOrder>` level.
Identify the order by `<SalesOrderNumber>` or `<Id>`.

```xml
<SalesOrder RecordOperation="Update" SalesOrderItemsOperation="Update">
  <Id>EXT-ORD-001</Id>
  <SalesOrderNumber>12345</SalesOrderNumber>
  <Status>OnHold</Status>
  <SalesOrderItems>
    <Item RecordOperation="Upsert">
      <Sku>PROD001</Sku>
      <QtyOrdered>5</QtyOrdered>
      <UnitPrice>49.99</UnitPrice>
    </Item>
  </SalesOrderItems>
</SalesOrder>
```
