# Sage 200 Stock Transaction XML — Full Reference

Source: https://docs.zynk.com/workflow/developers/sage-200/stock-transaction-xml.html

## Transaction Types
| `StockTransactionType` | Sage UI Equivalent | Use When |
|------------------------|--------------------|----------|
| `MovementIn` | Add Stock | Adding stock without a Purchase Order |
| `WriteOff` | Write Off | Removing damaged/lost stock |
| `Transfer` | Transfer | Moving stock between warehouses/bins |
| `GoodsOut` | Out - SOP | Adjusting stock out tied to a Sales Ledger account |

> Use `GoodsOut` only when importing financial info directly against Sales Ledger.  
> Prefer Sales Order workflow (import SO → GDN) over direct `GoodsOut` transactions for normal order fulfilment.

## Shared Fields (all types)
| XML Field | Required | Notes |
|-----------|----------|-------|
| `Id` | Optional | External ID for duplicate prevention |
| `StockTransactionType` | **Required** | See types above |
| `StockCode` | **Required** | Stock item code in Sage |
| `Qty` | **Required** | Quantity to adjust |
| `Reference` | Optional | string 20 — visible in Sage |
| `SecondReference` | Optional | string 20 |
| `StockTransactionDate` | Optional | ISO 8601; defaults to import date |
| `Details` | Optional | Additional description |
| `AnalysisCode1/2/3` | Optional | string 60 each |

## Type-Specific Fields

### MovementIn
| XML Field | Required | Notes |
|-----------|----------|-------|
| `Location` | **Required** | Warehouse name |
| `Bin` | Optional | Defaults to first bin |
| `CostPrice` | Optional | Unit cost price |

### WriteOff
| XML Field | Required | Notes |
|-----------|----------|-------|
| `ReasonCode` | **Required** | Write-off category name (must exist in Sage) |
| `Location` | **Required** | Warehouse name |
| `Bin` | Optional | |

### Transfer
| XML Field | Required | Notes |
|-----------|----------|-------|
| `TransferFrom/Warehouse` | **Required** | Source warehouse |
| `TransferFrom/Bin` | Optional | |
| `TransferTo/Warehouse` | **Required** | Destination warehouse |
| `TransferTo/Bin` | Optional | |

### GoodsOut
| XML Field | Required | Notes |
|-----------|----------|-------|
| `SourceAreaReference` | **Required** | Sales Ledger account number (customer A/C ref) |
| `SalesPrice` | **Required** | Unit sales price |
| `Location` | **Required** | Warehouse to ship from |
| `CostPrice` | Optional | Only for Standard Cost Method items |
| `Bin` | Optional | |

## Traceable Items (Batch / Serial)
```xml
<Batches>
  <Batch>
    <IdentificationNo>BATCH00001</IdentificationNo>  <!-- or serial number -->
    <Quantity>2</Quantity>                            <!-- always 1 for serial items -->
    <!-- For MovementIn only — optional batch attributes: -->
    <Attributes>
      <Attribute><Name>AlternativeReference</Name><Value>ALT-001</Value></Attribute>
      <Attribute><Name>UseByDate</Name><Value>2025-12-31</Value></Attribute>
      <Attribute><Name>SellByDate</Name><Value>2025-11-30</Value></Attribute>
      <Attribute><Name>Finish</Name><Value>Glossy</Value></Attribute>
    </Attributes>
  </Batch>
</Batches>
```

## Nominal Postings (optional, when task setting enabled)
```xml
<CreditNominalSpecification>
  <Code>4001</Code>
  <CostCentre>03</CostCentre>
  <Department>03</Department>
</CreditNominalSpecification>
<DebitNominalSpecification>
  <Code>4001</Code>
  <CostCentre>03</CostCentre>
  <Department>03</Department>
</DebitNominalSpecification>
```

## Complete Samples

### MovementIn (minimal)
```xml
<Company xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
         xmlns:xsd="http://www.w3.org/2001/XMLSchema">
  <StockTransactions>
    <StockTransaction>
      <Id>SAM-TX-001</Id>
      <StockTransactionType>MovementIn</StockTransactionType>
      <StockCode>BOARD001</StockCode>
      <Qty>5</Qty>
      <Location>HOME</Location>
    </StockTransaction>
  </StockTransactions>
</Company>
```

### WriteOff (minimal)
```xml
<StockTransaction>
  <StockTransactionType>WriteOff</StockTransactionType>
  <StockCode>BOARD001</StockCode>
  <Qty>1</Qty>
  <ReasonCode>DAMAGED</ReasonCode>
  <Location>HOME</Location>
</StockTransaction>
```

### Transfer (minimal)
```xml
<StockTransaction>
  <StockTransactionType>Transfer</StockTransactionType>
  <StockCode>BOARD001</StockCode>
  <Qty>2</Qty>
  <TransferFrom><Warehouse>HOME</Warehouse></TransferFrom>
  <TransferTo><Warehouse>FACTORY</Warehouse></TransferTo>
</StockTransaction>
```

### GoodsOut (minimal)
```xml
<StockTransaction>
  <StockTransactionType>GoodsOut</StockTransactionType>
  <StockCode>BOARD001</StockCode>
  <Qty>3</Qty>
  <SourceAreaReference>CUST001</SourceAreaReference>
  <SalesPrice>25.75</SalesPrice>
  <Location>HOME</Location>
</StockTransaction>
```
