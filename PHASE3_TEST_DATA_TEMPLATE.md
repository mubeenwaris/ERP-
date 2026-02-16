# Phase 3 - Test Data Template

## 📝 Pre-Testing Data Setup

Use this template to set up test data before starting Phase 3 testing.

---

## 1. Locations

Create at least 2 locations:

```
Location 1:
- Name: "Main Store"
- Address: "123 Main Street"
- Type: RETAIL

Location 2:
- Name: "Warehouse A"
- Address: "456 Warehouse Road"
- Type: WAREHOUSE
```

**API:** `POST /api/locations`

---

## 2. Suppliers

Create at least 2 suppliers:

```
Supplier 1:
- Name: "ABC Suppliers"
- Contact Person: "John Doe"
- Email: "john@abc.com"
- Phone: "+1234567890"
- Address: "789 Supplier Ave"

Supplier 2:
- Name: "XYZ Distributors"
- Contact Person: "Jane Smith"
- Email: "jane@xyz.com"
- Phone: "+0987654321"
```

**API:** `POST /api/suppliers`

---

## 3. Customers

Create at least 2 customers:

```
Customer 1:
- Name: "Retail Customer"
- Email: "retail@customer.com"
- Phone: "+1111111111"
- Address: "100 Customer Street"

Customer 2:
- Name: "Wholesale Customer"
- Email: "wholesale@customer.com"
- Phone: "+2222222222"
- Address: "200 Business Ave"
```

**API:** `POST /api/customers`

---

## 4. Products

Create at least 5 products with different scenarios:

### Product A - Standard Product
```
- Name: "Product A"
- SKU: "PROD-A-001"
- Category: "Electronics" (or create category)
- Cost Price: 100.00
- Selling Price: 150.00
- UOM: "PCS" (or create UOM)
- Initial Stock: 0
- Reorder Level: 10
```

### Product B - High Value Product
```
- Name: "Product B"
- SKU: "PROD-B-002"
- Category: "Electronics"
- Cost Price: 500.00
- Selling Price: 750.00
- UOM: "PCS"
- Initial Stock: 0
- Reorder Level: 5
```

### Product C - Low Value Product
```
- Name: "Product C"
- SKU: "PROD-C-003"
- Category: "Accessories"
- Cost Price: 10.00
- Selling Price: 15.00
- UOM: "PCS"
- Initial Stock: 0
- Reorder Level: 50
```

### Product D - Raw Material (for Production)
```
- Name: "Raw Material D"
- SKU: "RAW-D-004"
- Category: "Raw Materials"
- Cost Price: 25.00
- Selling Price: 0 (not for sale)
- UOM: "KG"
- Initial Stock: 0
```

### Product E - Finished Good (for Production)
```
- Name: "Finished Product E"
- SKU: "FIN-E-005"
- Category: "Finished Goods"
- Cost Price: 0 (calculated from production)
- Selling Price: 200.00
- UOM: "PCS"
- Initial Stock: 0
```

**API:** `POST /api/products`

---

## 5. Expense Categories

Create expense categories:

```
Category 1:
- Name: "Office Supplies"
- Description: "Office and stationery items"
- Is Active: true

Category 2:
- Name: "Utilities"
- Description: "Electricity, water, internet"
- Is Active: true

Category 3:
- Name: "Transportation"
- Description: "Fuel, vehicle maintenance"
- Is Active: true
```

**API:** `POST /api/expenses/categories`

---

## 6. Plants (for Production)

If testing production:

```
Plant 1:
- Name: "Main Factory"
- Code: "FACTORY-001"
- Location: "Main Store" (link to location)
- Manager: (select user)
- Status: ACTIVE

Production Line 1:
- Name: "Assembly Line 1"
- Code: "LINE-001"
- Plant: "Main Factory"
- Capacity: 1000
- Status: ACTIVE
```

**API:** 
- `POST /api/plants`
- `POST /api/plants/:id/lines`

---

## 📊 Test Scenarios Data

### Scenario 1: Simple Purchase → Sale Flow

**Purchase Order:**
```
Supplier: ABC Suppliers
Items:
  - Product A: 100 units @ $100 = $10,000
  - Product B: 50 units @ $500 = $25,000
Total: $35,000
```

**Sale:**
```
Customer: Retail Customer
Location: Main Store
Items:
  - Product A: 10 units @ $150 = $1,500
  - Product B: 5 units @ $750 = $3,750
Subtotal: $5,250
Tax (10%): $525
Total: $5,775
Payment: CASH
```

**Expected Results:**
- Stock A: 0 → 100 → 90
- Stock B: 0 → 50 → 45
- Financial Events:
  - COST_PURCHASE: $35,000
  - REVENUE: $5,775

---

### Scenario 2: Credit Sale → Payment Flow

**Credit Sale:**
```
Customer: Wholesale Customer
Items:
  - Product A: 20 units @ $150 = $3,000
Total: $3,000
Payment: CREDIT
```

**Add Payment:**
```
Amount: $1,500
Method: BANK_TRANSFER
Reference: "PAY-001"
```

**Expected Results:**
- Customer Balance: $0 → $3,000 → $1,500
- Sale Status: CREDIT → PARTIAL
- Payment Status: PENDING → PARTIAL

---

### Scenario 3: Production Flow

**Production Order:**
```
Product: Finished Product E
Quantity: 100 units
Materials:
  - Raw Material D: 200 KG
Plant: Main Factory
```

**Expected Results:**
- Raw Material D: 0 → -200 KG
- Finished Product E: 0 → +100 units
- COST_PRODUCTION: 200 × $25 = $5,000

---

### Scenario 4: Return Flow

**Purchase Return:**
```
Purchase Order: (from Scenario 1)
Items:
  - Product A: 5 units
Reason: DEFECTIVE
```

**Sale Return:**
```
Sale: (from Scenario 1)
Items:
  - Product A: 2 units
Reason: CUSTOMER_REQUEST
Refund Method: CASH
```

**Expected Results:**
- Stock A: 90 → 85 (purchase return) → 87 (sale return)
- Financial Events:
  - COST_ADJUSTMENT: -$500 (purchase return)
  - COST_ADJUSTMENT: -$300 (sale return, reverses revenue)

---

## 🧪 Edge Case Test Data

### Test Negative Stock Prevention
```
1. Product with stock = 5
2. Try to sell 10 units
Expected: Error - Insufficient stock
```

### Test Over-Receive
```
1. Purchase order: 100 units
2. Try to receive 120 units (without allowOverReceive flag)
Expected: Error - Exceeds remaining quantity
```

### Test Partial Receive
```
1. Purchase order: 100 units
2. Receive: 60 units
3. Next expected date: Tomorrow
Expected: Status = PARTIAL, can receive remaining 40 later
```

### Test Multiple Returns
```
1. Sale: 10 units
2. Return 1: 3 units
3. Return 2: 2 units
Expected: Can return max 5 more units (10 - 3 - 2 = 5)
```

---

## 📋 Data Verification Queries

After testing, verify data with these checks:

### Stock Verification
```sql
-- Check stock balance
SELECT p.name, sb.quantity, l.name as location
FROM stock_balances sb
JOIN products p ON sb.product_id = p.id
JOIN locations l ON sb.location_id = l.id
ORDER BY p.name, l.name;

-- Check stock transactions
SELECT st.type, p.name, st.quantity, st.created_at
FROM stock_transactions st
JOIN products p ON st.product_id = p.id
ORDER BY st.created_at DESC
LIMIT 20;
```

### Financial Events Verification
```sql
-- Check financial events
SELECT type, amount, reference_type, reference_id, created_at
FROM financial_events
ORDER BY created_at DESC
LIMIT 20;

-- Calculate profit
SELECT 
  SUM(CASE WHEN type = 'REVENUE' THEN amount ELSE 0 END) as total_revenue,
  SUM(CASE WHEN type IN ('COST_PURCHASE', 'COST_PRODUCTION', 'COST_ADJUSTMENT') THEN amount ELSE 0 END) as total_costs,
  SUM(CASE WHEN type = 'REVENUE' THEN amount ELSE 0 END) - 
  SUM(CASE WHEN type IN ('COST_PURCHASE', 'COST_PRODUCTION', 'COST_ADJUSTMENT') THEN amount ELSE 0 END) as profit
FROM financial_events;
```

---

## 🎯 Quick Test Checklist

Before starting detailed testing:

- [ ] All test data created
- [ ] Products have cost and selling prices
- [ ] Initial stock = 0 (to test purchase receive)
- [ ] At least one location exists
- [ ] At least one supplier exists
- [ ] At least one customer exists
- [ ] Expense categories created
- [ ] Backend running
- [ ] Frontend connected
- [ ] Login successful

---

## 📝 Test Data Reset

If you need to reset test data:

```sql
-- WARNING: This will delete all transaction data!
-- Only use in development/testing environment

DELETE FROM financial_events;
DELETE FROM stock_transactions;
DELETE FROM stock_balances;
DELETE FROM sale_returns;
DELETE FROM sales;
DELETE FROM purchase_returns;
DELETE FROM purchase_orders;
DELETE FROM production_orders;
DELETE FROM expenses;
DELETE FROM cash_transactions;
DELETE FROM cash_in_hand;

-- Reset product stock (optional)
UPDATE products SET deleted_at = NULL WHERE deleted_at IS NOT NULL;
```

---

**Use this template to set up your test environment! 🚀**

