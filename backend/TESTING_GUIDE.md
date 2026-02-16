# Testing Guide for Phase 5 & 6 Implementation

## Overview
This guide covers testing strategies for the Phase 5 (Reports & Profit) and Phase 6 (Hardening & Scale) implementations.

## Backend API Testing

### 1. Dashboard APIs
```bash
# Get overall dashboard metrics
curl -X GET "http://localhost:5000/api/dashboard" \
  -H "Authorization: Bearer <token>" \
  -H "X-Tenant-Id: <tenant-id>"

# Get factory dashboard metrics
curl -X GET "http://localhost:5000/api/dashboard/factory?plantId=<plant-id>" \
  -H "Authorization: Bearer <token>" \
  -H "X-Tenant-Id: <tenant-id>"
```

### 2. Profit Reports APIs
```bash
# Overall profit
curl -X GET "http://localhost:5000/api/profit?startDate=2024-01-01&endDate=2024-12-31" \
  -H "Authorization: Bearer <token>" \
  -H "X-Tenant-Id: <tenant-id>"

# Daily profit
curl -X GET "http://localhost:5000/api/profit/daily?date=2024-01-15" \
  -H "Authorization: Bearer <token>" \
  -H "X-Tenant-Id: <tenant-id>"

# Monthly profit
curl -X GET "http://localhost:5000/api/profit/monthly?year=2024&month=1" \
  -H "Authorization: Bearer <token>" \
  -H "X-Tenant-Id: <tenant-id>"

# Profit by product
curl -X GET "http://localhost:5000/api/profit/product?startDate=2024-01-01&endDate=2024-12-31" \
  -H "Authorization: Bearer <token>" \
  -H "X-Tenant-Id: <tenant-id>"

# Profit by plant
curl -X GET "http://localhost:5000/api/profit/plant?startDate=2024-01-01&endDate=2024-12-31" \
  -H "Authorization: Bearer <token>" \
  -H "X-Tenant-Id: <tenant-id>"

# Factory profit
curl -X GET "http://localhost:5000/api/factory/profit?plantId=<plant-id>" \
  -H "Authorization: Bearer <token>" \
  -H "X-Tenant-Id: <tenant-id>"
```

### 3. Sales Reports APIs
```bash
# Daily sales
curl -X GET "http://localhost:5000/api/sales-reports/daily?date=2024-01-15" \
  -H "Authorization: Bearer <token>" \
  -H "X-Tenant-Id: <tenant-id>"

# Monthly sales
curl -X GET "http://localhost:5000/api/sales-reports/monthly?year=2024&month=1" \
  -H "Authorization: Bearer <token>" \
  -H "X-Tenant-Id: <tenant-id>"

# Hourly sales
curl -X GET "http://localhost:5000/api/sales-reports/hourly?date=2024-01-15" \
  -H "Authorization: Bearer <token>" \
  -H "X-Tenant-Id: <tenant-id>"

# Sales by product
curl -X GET "http://localhost:5000/api/sales-reports/product?startDate=2024-01-01&endDate=2024-12-31" \
  -H "Authorization: Bearer <token>" \
  -H "X-Tenant-Id: <tenant-id>"

# Sales by location
curl -X GET "http://localhost:5000/api/sales-reports/location?startDate=2024-01-01&endDate=2024-12-31" \
  -H "Authorization: Bearer <token>" \
  -H "X-Tenant-Id: <tenant-id>"

# Sales by plant
curl -X GET "http://localhost:5000/api/sales-reports/plant?startDate=2024-01-01&endDate=2024-12-31" \
  -H "Authorization: Bearer <token>" \
  -H "X-Tenant-Id: <tenant-id>"
```

### 4. Factory Reports APIs
```bash
# Production reports
curl -X GET "http://localhost:5000/api/factory/reports/production?startDate=2024-01-01&endDate=2024-12-31" \
  -H "Authorization: Bearer <token>" \
  -H "X-Tenant-Id: <tenant-id>"

# Material reports
curl -X GET "http://localhost:5000/api/factory/reports/material?startDate=2024-01-01&endDate=2024-12-31" \
  -H "Authorization: Bearer <token>" \
  -H "X-Tenant-Id: <tenant-id>"

# Quality reports
curl -X GET "http://localhost:5000/api/factory/reports/quality?startDate=2024-01-01&endDate=2024-12-31" \
  -H "Authorization: Bearer <token>" \
  -H "X-Tenant-Id: <tenant-id>"

# Waste reports
curl -X GET "http://localhost:5000/api/factory/reports/waste?startDate=2024-01-01&endDate=2024-12-31" \
  -H "Authorization: Bearer <token>" \
  -H "X-Tenant-Id: <tenant-id>"

# Warehouse reports
curl -X GET "http://localhost:5000/api/factory/reports/warehouse?startDate=2024-01-01&endDate=2024-12-31" \
  -H "Authorization: Bearer <token>" \
  -H "X-Tenant-Id: <tenant-id>"

# Costing reports
curl -X GET "http://localhost:5000/api/factory/costing?startDate=2024-01-01&endDate=2024-12-31" \
  -H "Authorization: Bearer <token>" \
  -H "X-Tenant-Id: <tenant-id>"
```

### 5. Work Orders APIs
```bash
# List work orders
curl -X GET "http://localhost:5000/api/work-orders" \
  -H "Authorization: Bearer <token>" \
  -H "X-Tenant-Id: <tenant-id>"

# Get work order schedule
curl -X GET "http://localhost:5000/api/work-orders/schedule?startDate=2024-01-01&endDate=2024-12-31" \
  -H "Authorization: Bearer <token>" \
  -H "X-Tenant-Id: <tenant-id>"

# Create work order
curl -X POST "http://localhost:5000/api/work-orders" \
  -H "Authorization: Bearer <token>" \
  -H "X-Tenant-Id: <tenant-id>" \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Test Work Order",
    "description": "Test description",
    "status": "DRAFT",
    "priority": "MEDIUM",
    "plantId": "<plant-id>",
    "productionOrderId": "<production-order-id>"
  }'
```

### 6. BOM APIs
```bash
# List BOMs
curl -X GET "http://localhost:5000/api/bom" \
  -H "Authorization: Bearer <token>" \
  -H "X-Tenant-Id: <tenant-id>"

# Create BOM
curl -X POST "http://localhost:5000/api/bom" \
  -H "Authorization: Bearer <token>" \
  -H "X-Tenant-Id: <tenant-id>" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Test BOM",
    "description": "Test BOM description",
    "productId": "<product-id>",
    "version": 1,
    "items": [
      {
        "materialId": "<material-id>",
        "quantity": 10,
        "uomId": "<uom-id>"
      }
    ]
  }'
```

### 7. Quality Control APIs
```bash
# List inspections
curl -X GET "http://localhost:5000/api/quality-control/inspections" \
  -H "Authorization: Bearer <token>" \
  -H "X-Tenant-Id: <tenant-id>"

# Create inspection
curl -X POST "http://localhost:5000/api/quality-control/inspections" \
  -H "Authorization: Bearer <token>" \
  -H "X-Tenant-Id: <tenant-id>" \
  -H "Content-Type: application/json" \
  -d '{
    "inspectionNumber": "QC-2024-001",
    "title": "Test Inspection",
    "status": "PENDING",
    "batchId": "<batch-id>",
    "factoryReceivingItemId": "<receiving-item-id>"
  }'
```

### 8. Waste Management APIs
```bash
# List waste records
curl -X GET "http://localhost:5000/api/waste-management" \
  -H "Authorization: Bearer <token>" \
  -H "X-Tenant-Id: <tenant-id>"

# Create waste record
curl -X POST "http://localhost:5000/api/waste-management" \
  -H "Authorization: Bearer <token>" \
  -H "X-Tenant-Id: <tenant-id>" \
  -H "Content-Type: application/json" \
  -d '{
    "productId": "<product-id>",
    "quantity": 10,
    "wasteType": "SCRAP",
    "reason": "Test waste",
    "warehouseId": "<warehouse-id>"
  }'
```

### 9. Settings APIs
```bash
# Get account settings
curl -X GET "http://localhost:5000/api/settings/account" \
  -H "Authorization: Bearer <token>" \
  -H "X-Tenant-Id: <tenant-id>"

# Update account settings
curl -X PATCH "http://localhost:5000/api/settings/account" \
  -H "Authorization: Bearer <token>" \
  -H "X-Tenant-Id: <tenant-id>" \
  -H "Content-Type: application/json" \
  -d '{
    "companyName": "Updated Company Name",
    "timezone": "UTC",
    "currency": "USD"
  }'
```

## Frontend Testing

### React Query Hooks
All frontend hooks are available in `frontend/hooks/`:
- `useDashboard.ts` - Dashboard metrics
- `useProfitReports.ts` - Profit reports
- `useSalesReports.ts` - Sales reports
- `useInventoryReports.ts` - Inventory reports
- `useStockMovementReports.ts` - Stock movement reports
- `useFactoryReports.ts` - Factory reports (updated)
- `useWorkOrders.ts` - Work orders (updated)
- `useBom.ts` - BOM (updated)
- `useQualityControl.ts` - Quality control (updated)
- `useWasteManagement.ts` - Waste management (updated)
- `useSettings.ts` - Settings (new)
- `useWorkOrderSchedule.ts` - Work order schedule (new)

### Example Usage
```typescript
import { useDashboard } from '@/hooks/useDashboard'
import { useProfitReports } from '@/hooks/useProfitReports'

function DashboardComponent() {
  const { data: dashboard, isLoading } = useDashboard()
  const { data: dailyProfit } = useDailyProfit('2024-01-15')
  
  if (isLoading) return <div>Loading...</div>
  
  return (
    <div>
      <h1>Total Revenue: {dashboard?.totalRevenue}</h1>
      <h2>Daily Profit: {dailyProfit?.netProfit}</h2>
    </div>
  )
}
```

## Integration Testing Checklist

- [ ] Dashboard metrics load correctly
- [ ] Profit reports calculate correctly
- [ ] Sales reports filter by date/location/plant
- [ ] Factory reports show production/material/quality data
- [ ] Work orders can be created and scheduled
- [ ] BOM validation works before production start
- [ ] Quality inspections link to batches correctly
- [ ] Waste management records stock and cost impact
- [ ] Settings can be updated
- [ ] All APIs respect multi-tenancy
- [ ] Redis caching works (if configured)
- [ ] Security headers are present
- [ ] Rate limiting works

## Performance Testing

1. **Dashboard Caching**: Verify dashboard metrics are cached for 5 minutes
2. **Report Performance**: Large date ranges should complete within 5 seconds
3. **Concurrent Requests**: Test with 10+ simultaneous API calls
4. **Database Queries**: Check query execution time in logs

## Security Testing

1. **Multi-tenancy**: Verify tenant isolation on all endpoints
2. **Role-based Access**: Test with different user roles
3. **Input Validation**: Test with invalid/malicious input
4. **SQL Injection**: Verify parameterized queries
5. **XSS Protection**: Test with script tags in input fields

