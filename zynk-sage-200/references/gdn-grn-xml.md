# Sage 200 GDN / GRN XML — Full Reference

## GDN — Goods Despatch Note
Source: https://docs.zynk.com/workflow/developers/sage-200/gdn-xml.html

Zynk task: **Import Goods Despatch Notes**  
Trigger: despatch items on an existing Sales Order in Sage 200.

### Despatch Note Fields
| XML Field | Required | Notes |
|-----------|----------|-------|
| `Id` | Optional | External ID for duplicate prevention (recommended) |
| `OrderNumber` | Required (if no CustomerOrderNumber) | Sage SOP order number |
| `CustomerOrderNumber` | Required (if no OrderNumber) | Customer's PO number |
| `InvoiceDate` | Optional | Used when Auto Print Invoice is enabled on the task |

### Goods Note Fields
| XML Field | Required | Notes |
|-----------|----------|-------|
| `Type` | **Required** | Must be exactly `GoodsDespatchedNote` |
| `Date` | Optional | ISO 8601; defaults to current date |
| `Sku` | **Required** | Stock item code |
| `Quantity` | **Required** | Qty to despatch |

### Auto-Despatch All Items
Omit `<GoodsNotes>` entirely to automatically despatch all allocated items:
```xml
<DespatchNote>
  <OrderNumber>0000001579</OrderNumber>
  <!-- no GoodsNotes = despatch everything allocated -->
</DespatchNote>
```

### Full Sample
```xml
<?xml version="1.0" encoding="utf-8"?>
<Company xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
         xmlns:xsd="http://www.w3.org/2001/XMLSchema">
  <DespatchNotes>
    <DespatchNote>
      <Id>DESP-2024-001</Id>
      <OrderNumber>0000001579</OrderNumber>
      <InvoiceDate>2024-01-15T00:00:00</InvoiceDate>
      <GoodsNotes>
        <GoodsNote>
          <Type>GoodsDespatchedNote</Type>
          <Date>2024-01-15T00:00:00</Date>
          <Sku>PROD001</Sku>
          <Quantity>3</Quantity>
        </GoodsNote>
        <GoodsNote>
          <Type>GoodsDespatchedNote</Type>
          <Date>2024-01-15T00:00:00</Date>
          <Sku>PROD002</Sku>
          <Quantity>1</Quantity>
        </GoodsNote>
      </GoodsNotes>
    </DespatchNote>
  </DespatchNotes>
</Company>
```

---

## GRN — Goods Received Note
Source: https://docs.zynk.com/workflow/developers/sage-200/grn-xml.html  
Source (V2): https://docs.zynk.com/workflow/developers/sage-200/grn-xml-v2.html

Zynk task: **Import Goods Received Notes**  
Trigger: receive items against an existing Purchase Order in Sage 200.

### GRN Note Fields (V1)
| XML Field | Required | Notes |
|-----------|----------|-------|
| `Id` | Optional | External ID for duplicate prevention |
| `OrderNumber` | Required | Purchase Order number in Sage |
| `GoodsNote/Type` | Required | Must be `GoodsReceivedNote` |
| `GoodsNote/Date` | Optional | ISO 8601 |
| `GoodsNote/Sku` | Required | Stock item code |
| `GoodsNote/Quantity` | Required | Qty received |

### GRN Minimal Sample
```xml
<?xml version="1.0" encoding="utf-8"?>
<Company xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
         xmlns:xsd="http://www.w3.org/2001/XMLSchema">
  <GoodsNotes>
    <GoodsNote>
      <Id>GRN-2024-001</Id>
      <OrderNumber>0000000042</OrderNumber>
      <GoodsNotes>
        <GoodsNote>
          <Type>GoodsReceivedNote</Type>
          <Date>2024-01-15T00:00:00</Date>
          <Sku>PROD001</Sku>
          <Quantity>10</Quantity>
        </GoodsNote>
      </GoodsNotes>
    </GoodsNote>
  </GoodsNotes>
</Company>
```

### Notes on GRN V2
GRN V2 (`grn-xml-v2.html`) supports additional fields for bin-level receipts and
traceable items. Use V2 when:
- Receiving into specific bins within a warehouse
- Dealing with batch/serial numbered items
- Needing to specify cost prices per line

See: https://docs.zynk.com/workflow/developers/sage-200/grn-xml-v2.html
