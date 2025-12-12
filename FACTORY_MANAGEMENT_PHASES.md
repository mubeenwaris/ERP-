# 🏭 Factory Management System - Phase-Wise Implementation Plan

## 📋 Table of Contents
1. [Overview](#overview)
2. [Phase 1: Foundation & Warehouse Management](#phase-1-foundation--warehouse-management)
3. [Phase 2: Plant Management & Material Flow](#phase-2-plant-management--material-flow)
4. [Phase 3: Receiving & Batch Tracking](#phase-3-receiving--batch-tracking)
5. [Phase 4: Production Planning (BOM & Work Orders)](#phase-4-production-planning-bom--work-orders)
6. [Phase 5: Production Execution](#phase-5-production-execution)
7. [Phase 6: Quality Control & Waste Management](#phase-6-quality-control--waste-management)
8. [Phase 7: Costing & Reporting](#phase-7-costing--reporting)
9. [Phase 8: Advanced Features & Optimization](#phase-8-advanced-features--optimization)
10. [Phase 9: Testing & Documentation](#phase-9-testing--documentation)

---

## 🎯 Overview

This document provides a detailed, phase-wise implementation plan for converting the existing **Retailer Inventory Management System** into a complete **Factory Management System**. 

### Conversion Strategy

This is a **complete transformation** approach where existing retailer features are being converted to factory management features:

- **Sales** → **Production Orders** (finished goods)
- **Purchases** → **Material Receiving** (raw materials from suppliers)
- **Stock Management** → **Warehouse Stock** (zones, batches, capacity)
- **Locations** → **Warehouses/Plants** (storage and production facilities)
- **POS** → **Production Execution** (real-time production tracking)
- **Customers** → **Suppliers** (or remove if not needed)
- **Inventory** → **Material Flow & Production Tracking**

### Current Status

**Phase 1 (Partially Complete):**
- ✅ Database schema with warehouse models
- ✅ Warehouse backend module (CRUD, capacity, zones)
- ✅ Warehouse frontend pages
- ✅ Zone management
- ✅ Capacity management and alerts
- ✅ Navigation converted to factory management
- ✅ Dashboard converted to factory dashboard
- ⏳ Remaining: Complete capacity background jobs, final testing

**Next Phases:**
- Phase 2: Plant Management & Material Flow (Material Requests, Transfers)
- Phase 3: Receiving & Batch Tracking
- Phase 4: Production Planning (BOM & Work Orders)
- Phase 5: Production Execution
- Phase 6: Quality Control & Waste Management
- Phase 7: Costing & Reporting

Each phase includes:
- **Goals & Objectives**
- **Detailed Tasks**
- **Database Changes**
- **Backend Implementation** (transforming existing modules)
- **Frontend Implementation** (converting existing pages)
- **Integration Points**
- **Testing Requirements**
- **Deliverables**

**Total Timeline:** 12-14 weeks (adjusted for conversion approach)

---

## 📅 Phase 1: Foundation & Warehouse Management

**Duration:** 2 weeks  
**Status:** ✅ **PARTIALLY COMPLETE** (Warehouses implemented, remaining tasks in progress)  
**Goal:** Set up core infrastructure and warehouse management system

### Conversion Notes
- **Locations Module**: Keep existing but add warehouse/plant relations
- **Stock Module**: Transform to Warehouse Stock with zones and batches
- **Navigation**: Already converted to factory management structure
- **Dashboard**: Already converted to factory dashboard

### Week 1: Database & Core Infrastructure

#### Day 1-2: Database Schema Setup

**Tasks:**
1. **Add Warehouse Models to Prisma Schema**
   - Add all enums (WarehouseType, WarehouseStatus, ZoneType, etc.)
   - Add Warehouse model
   - Add WarehouseZone model
   - Add WarehouseStockBalance model
   - Add WarehouseCapacityAlert model
   - Update Location model relations
   - Update User model relations

2. **Create Migration**
   ```bash
   npm run prisma:migrate dev --name add_warehouse_management
   ```

3. **Update Master Schema** (if needed for multi-tenant)
   - Ensure warehouse models are tenant-scoped

4. **Seed Initial Data**
   - Create seed script for default warehouse types
   - Create sample warehouses for testing

**Files to Create/Modify:**
- `backend/prisma/schema.prisma` - Add warehouse models
- `backend/prisma/migrations/` - Create migration
- `backend/prisma/seed.ts` - Update seed script

**Deliverables:**
- ✅ Database schema with warehouse models (COMPLETE)
- ✅ Migration created and tested (COMPLETE)
- ✅ Seed data for testing (COMPLETE)
- ✅ Location model updated with warehouse/plant relations (COMPLETE)

---

#### Day 3-4: Warehouse Backend Module

**Tasks:**
1. **Create Warehouses Module**
   ```typescript
   // backend/src/warehouses/warehouses.module.ts
   @Module({
     imports: [PrismaModule, AuditModule],
     controllers: [WarehousesController],
     providers: [WarehousesService],
     exports: [WarehousesService],
   })
   ```

2. **Implement WarehousesService**
   - CRUD operations
   - Capacity management methods
   - Manager assignment
   - Status management
   - Statistics methods

3. **Implement WarehousesController**
   - All CRUD endpoints
   - Capacity endpoints
   - Manager assignment endpoints
   - Statistics endpoints

4. **Create DTOs**
   - `CreateWarehouseDto`
   - `UpdateWarehouseDto`
   - `WarehouseFiltersDto`
   - `UpdateCapacityDto`
   - `AssignManagerDto`

5. **Add Permissions**
   - Add all factory management permissions to `permission.definitions.ts`
   - Permissions for: warehouses, plants, material requests, transfers, receiving, batches, BOM, work orders, production orders, quality, waste, costing, reports
   - Update role permissions seed
   - Create default roles (Warehouse Manager, Plant Manager, Production Manager, etc.)

**Files to Create:**
- `backend/src/warehouses/warehouses.module.ts`
- `backend/src/warehouses/warehouses.service.ts`
- `backend/src/warehouses/warehouses.controller.ts`
- `backend/src/warehouses/dto/create-warehouse.dto.ts`
- `backend/src/warehouses/dto/update-warehouse.dto.ts`
- `backend/src/warehouses/dto/warehouse-filters.dto.ts`

**Deliverables:**
- ✅ Warehouse CRUD API working (COMPLETE)
- ✅ Capacity management functional (COMPLETE)
- ✅ Permissions configured (COMPLETE)
- ✅ Zones module integrated (COMPLETE)
- ✅ Direct zones controller for zone operations (COMPLETE)

---

#### Day 5: Warehouse Zones Module

**Tasks:**
1. **Create Zones Module**
   - ZonesService
   - ZonesController
   - DTOs

2. **Implement Zone Management**
   - Create zone within warehouse
   - Update zone
   - Delete zone
   - Zone capacity management

**Files to Create:**
- `backend/src/warehouses/zones/zones.service.ts`
- `backend/src/warehouses/zones/zones.controller.ts`
- `backend/src/warehouses/zones/dto/create-zone.dto.ts`

**Deliverables:**
- ✅ Zone management API working (COMPLETE)
- ✅ Nested zones under warehouses (COMPLETE)
- ✅ Direct zone access endpoints (COMPLETE)

---

### Week 2: Warehouse Frontend & Capacity Management

#### Day 1-2: Warehouse Frontend Pages

**Tasks:**
1. **Create Warehouse List Page**
   - List all warehouses with filters
   - Search functionality
   - Status indicators
   - Capacity indicators
   - Quick actions

2. **Create Warehouse Form Component**
   - Create/Edit warehouse form
   - Warehouse type selection
   - Location selection
   - Manager assignment
   - Capacity settings
   - Form validation

3. **Create Warehouse Details Page**
   - Warehouse information display
   - Capacity overview
   - Manager information
   - Statistics cards
   - Quick actions

**Files to Create:**
- `frontend/app/dashboard/factory/warehouses/page.tsx`
- `frontend/app/dashboard/factory/warehouses/create/page.tsx`
- `frontend/app/dashboard/factory/warehouses/[id]/page.tsx`
- `frontend/components/factory/warehouses/WarehouseList.tsx`
- `frontend/components/factory/warehouses/WarehouseForm.tsx`
- `frontend/components/factory/warehouses/WarehouseDetails.tsx`

**Deliverables:**
- ✅ Warehouse list page functional
- ✅ Create/Edit warehouse working
- ✅ Warehouse details page complete

---

#### Day 3: Warehouse Zones Frontend

**Tasks:**
1. **Create Zones Management Page**
   - List zones within warehouse
   - Create zone form
   - Edit zone
   - Delete zone
   - Zone capacity display

2. **Create Zone Components**
   - ZoneList component
   - ZoneForm component
   - ZoneCard component

**Files to Create:**
- `frontend/app/dashboard/factory/warehouses/[id]/zones/page.tsx`
- `frontend/components/factory/warehouses/ZonesList.tsx`
- `frontend/components/factory/warehouses/ZoneForm.tsx`

**Deliverables:**
- ✅ Zone management UI complete

---

#### Day 4-5: Capacity Management & Alerts

**Tasks:**
1. **Implement Capacity Calculation Service**
   - Calculate used capacity
   - Calculate available capacity
   - Check capacity thresholds
   - Generate capacity alerts

2. **Create Capacity Alert System**
   - Background job to check capacity (hourly)
   - Alert generation logic (WARNING, CRITICAL, FULL thresholds)
   - Alert notification system
   - Alert resolution tracking
   - Capacity calculation from WarehouseStockBalance
   - Automatic capacity updates on stock changes

3. **Frontend Capacity Display**
   - Capacity gauge/chart
   - Alert indicators
   - Capacity history

4. **Alert Management UI**
   - Alert list
   - Alert resolution
   - Alert settings

**Files to Create:**
- `backend/src/warehouses/capacity/capacity.service.ts`
- `backend/src/warehouses/capacity/capacity.controller.ts`
- `frontend/app/dashboard/factory/warehouses/[id]/capacity/page.tsx`
- `frontend/components/factory/warehouses/CapacityGauge.tsx`
- `frontend/components/factory/warehouses/CapacityAlerts.tsx`

**Deliverables:**
- ✅ Capacity management working (COMPLETE)
- ✅ Alert system functional (COMPLETE)
- ✅ Capacity UI complete (COMPLETE)
- ✅ Automatic capacity calculation (COMPLETE)
- ⏳ Background job for capacity monitoring (IN PROGRESS - scheduled task needed)

---

### Phase 1 Deliverables Summary

**✅ COMPLETED:**
- ✅ Database schema with warehouse models
- ✅ Warehouse CRUD API
- ✅ Zone management API (nested and direct)
- ✅ Capacity management system
- ✅ Alert system
- ✅ Warehouse frontend pages
- ✅ Zone management UI
- ✅ Capacity monitoring UI
- ✅ Permissions configured
- ✅ Navigation converted to factory management
- ✅ Dashboard converted to factory dashboard
- ✅ Header updated with factory actions

**⏳ REMAINING:**
- ⏳ Background scheduled job for capacity monitoring (hourly checks)
- ⏳ Unit tests for warehouse services
- ⏳ Integration tests for warehouse operations

---

## 📅 Phase 2: Plant Management & Material Flow

**Duration:** 2 weeks  
**Status:** ⏳ **PENDING**  
**Goal:** Implement plant management and material request/transfer system

### Conversion Notes
- **Locations Module**: Extend to support Plants (new Plant model)
- **Purchases Module**: Will be transformed to Material Receiving in Phase 3
- **Stock Module**: Extend to support Material Requests and Transfers
- **New Modules**: Material Requests, Material Transfers, Plants

### Week 3: Plant Management & Material Requests

#### Day 1-2: Plant Management Backend

**Tasks:**
1. **Add Plant Model to Schema**
   - Plant model
   - Update Location relations
   - Update User relations

2. **Create Plants Module**
   - PlantsService
   - PlantsController
   - DTOs

3. **Implement Plant Management**
   - CRUD operations
   - Manager assignment
   - Statistics

**Files to Create:**
- `backend/src/plants/plants.module.ts`
- `backend/src/plants/plants.service.ts`
- `backend/src/plants/plants.controller.ts`
- `backend/src/plants/dto/create-plant.dto.ts`

**Deliverables:**
- ✅ Plant management API working

---

#### Day 3-5: Material Requests Backend

**Tasks:**
1. **Add Material Request Models to Schema**
   - MaterialRequest model
   - MaterialRequestItem model
   - Update relations

2. **Create Material Requests Module**
   - MaterialRequestsService
   - MaterialRequestsController
   - DTOs

3. **Implement Request Workflow**
   - Create request
   - Submit for approval
   - Approval logic
   - Rejection logic
   - Release process
   - Stock validation

4. **Stock Validation Logic**
   - Check warehouse stock (WarehouseStockBalance)
   - Check batch availability
   - Check reserved quantities
   - Reserve stock on approval (update reservedQuantity)
   - Release stock on transfer (clear reservation, update quantity)
   - Validate warehouse capacity

**Files to Create:**
- `backend/src/material-requests/material-requests.module.ts`
- `backend/src/material-requests/material-requests.service.ts`
- `backend/src/material-requests/material-requests.controller.ts`
- `backend/src/material-requests/dto/create-material-request.dto.ts`
- `backend/src/material-requests/dto/approve-material-request.dto.ts`

**Deliverables:**
- ✅ Material request API working
- ✅ Approval workflow functional
- ✅ Stock validation working

---

### Week 4: Material Transfers & Frontend

#### Day 1-2: Material Transfers Backend

**Tasks:**
1. **Add Material Transfer Models to Schema**
   - MaterialTransfer model
   - MaterialTransferItem model
   - Update relations

2. **Create Material Transfers Module**
   - MaterialTransfersService
   - MaterialTransfersController
   - DTOs

3. **Implement Transfer Logic**
   - Create transfer from request
   - Transfer status management
   - Receive transfer
   - Partial receive
   - Stock transaction creation (type: TRANSFER)
   - WarehouseStockBalance updates (source and destination)
   - Release reserved quantities
   - Update warehouse capacity
   - Create capacity alerts if needed

**Files to Create:**
- `backend/src/material-transfers/material-transfers.module.ts`
- `backend/src/material-transfers/material-transfers.service.ts`
- `backend/src/material-transfers/material-transfers.controller.ts`

**Deliverables:**
- ✅ Material transfer API working
- ✅ Stock integration complete

---

#### Day 3-5: Material Flow Frontend

**Tasks:**
1. **Plant Management Frontend**
   - Plant list page
   - Create/Edit plant
   - Plant details page

2. **Material Request Frontend**
   - Request list page
   - Create request form
   - Request details page
   - Approval interface
   - Release interface
   - Stock validation display

3. **Material Transfer Frontend**
   - Transfer list page
   - Transfer details page
   - Receive transfer interface
   - Transfer status tracking

**Files to Create:**
- `frontend/app/dashboard/factory/plants/page.tsx`
- `frontend/app/dashboard/factory/material-requests/page.tsx`
- `frontend/app/dashboard/factory/material-requests/[id]/page.tsx`
- `frontend/app/dashboard/factory/material-transfers/page.tsx`
- `frontend/components/factory/material-requests/MaterialRequestForm.tsx`
- `frontend/components/factory/material-requests/MaterialRequestApproval.tsx`

**Deliverables:**
- ✅ Plant management UI complete
- ✅ Material request UI complete
- ✅ Material transfer UI complete
- ✅ Approval workflow UI functional

---

### Phase 2 Deliverables Summary

- ✅ Plant management system
- ✅ Material request system
- ✅ Material transfer system
- ✅ Approval workflow
- ✅ Stock integration
- ✅ All frontend pages
- ✅ End-to-end material flow working

---

## 📅 Phase 3: Receiving & Batch Tracking

**Duration:** 1.5 weeks  
**Status:** ⏳ **PENDING**  
**Goal:** Implement receiving process and batch/lot tracking

### Conversion Notes
- **Purchases Module**: Transform to Receiving Module
  - Purchase Orders → Receiving Records
  - Purchase Items → Receiving Items
  - Purchase workflow → Receiving workflow (quality check, acceptance)
- **Stock Module**: Extend to support batch tracking
- **New Module**: Batches (batch/lot tracking)

### Week 5: Receiving System

#### Day 1-3: Receiving Backend

**Tasks:**
1. **Add Receiving Models to Schema**
   - ReceivingRecord model
   - ReceivingItem model
   - Update PurchaseOrder relations
   - Update Supplier relations

2. **Create Receiving Module**
   - ReceivingService
   - ReceivingController
   - DTOs

3. **Implement Receiving Workflow**
   - Create receiving record
   - Add receiving items
   - Quality check process
   - Accept receiving
   - Reject receiving
   - Partial receiving support

4. **Integration with Purchase Orders**
   - Link receiving to purchase order
   - Update purchase order status
   - Track received quantities

5. **Stock Transaction Integration**
   - Create StockTransaction (type: RECEIPT) on acceptance
   - Update WarehouseStockBalance
   - Update warehouse capacity
   - Create capacity alerts if needed

**Files to Create:**
- `backend/src/receiving/receiving.module.ts`
- `backend/src/receiving/receiving.service.ts`
- `backend/src/receiving/receiving.controller.ts`
- `backend/src/receiving/dto/create-receiving.dto.ts`

**Deliverables:**
- ✅ Receiving API working
- ✅ Quality check workflow
- ✅ Purchase order integration
- ✅ StockTransaction creation on acceptance
- ✅ WarehouseStockBalance updates
- ✅ Capacity management integration

---

#### Day 4-5: Batch Tracking Backend

**Tasks:**
1. **Add Batch Model to Schema**
   - Batch model
   - Update Product relations
   - Update Warehouse relations
   - Update Zone relations

2. **Create Batches Module**
   - BatchesService
   - BatchesController
   - DTOs

3. **Implement Batch Management**
   - Create batch on receiving
   - Batch tracking
   - Batch consumption (FIFO algorithm)
   - Batch expiry tracking
   - Batch quality status
   - FIFO batch selection algorithm
   - Batch availability calculation

4. **Batch Creation on Receiving**
   - Auto-create batches when receiving is accepted
   - Batch number generation (format: {PRODUCT_CODE}-{YYYYMMDD}-{SEQUENCE})
   - Link to receiving record, purchase order, supplier
   - Set expiry dates (if provided)
   - Initialize batch quantities

5. **FIFO Batch Selection Algorithm**
   - Implement FIFO selection for material issues
   - Sort by: expiryDate → receivedDate → manufacturingDate
   - Select batches until required quantity is met
   - Update batch consumedQuantity and availableQuantity

**Files to Create:**
- `backend/src/batches/batches.module.ts`
- `backend/src/batches/batches.service.ts`
- `backend/src/batches/batches.controller.ts`

**Deliverables:**
- ✅ Batch tracking API working
- ✅ Batch creation on receiving
- ✅ Batch consumption logic (FIFO)
- ✅ Batch availability calculation
- ✅ Batch expiry tracking
- ✅ Batch status management

---

### Week 6 (Day 1-2): Receiving & Batch Frontend

**Tasks:**
1. **Receiving Frontend**
   - Receiving list page
   - Create receiving form
   - Receiving details page
   - Quality check interface
   - Accept/Reject interface

2. **Batch Management Frontend**
   - Batch list page
   - Batch details page
   - Batch selector component
   - Expiring batches alert
   - Batch quality status

**Files to Create:**
- `frontend/app/dashboard/factory/receiving/page.tsx`
- `frontend/app/dashboard/factory/receiving/[id]/page.tsx`
- `frontend/app/dashboard/factory/batches/page.tsx`
- `frontend/components/factory/receiving/ReceivingForm.tsx`
- `frontend/components/factory/receiving/QualityCheckForm.tsx`
- `frontend/components/factory/batches/BatchList.tsx`

**Deliverables:**
- ✅ Receiving UI complete
- ✅ Batch management UI complete

---

### Phase 3 Deliverables Summary

- ✅ Receiving system complete
- ✅ Batch tracking system
- ✅ Quality check workflow
- ✅ Batch creation automation
- ✅ Expiry tracking
- ✅ All frontend pages
- ✅ Integration with purchase orders

---

## 📅 Phase 4: Production Planning (BOM & Work Orders)

**Duration:** 2 weeks  
**Goal:** Implement BOM management and work order system

### Week 6 (Day 3-5): BOM Management

#### Day 3-4: BOM Backend

**Tasks:**
1. **Add BOM Models to Schema**
   - BillOfMaterials model
   - BOMItem model
   - Update Product relations

2. **Create BOM Module**
   - BOMService
   - BOMController
   - DTOs

3. **Implement BOM Management**
   - Create BOM
   - Add BOM items
   - BOM versioning
   - BOM approval
   - BOM cost calculation
   - Get active BOM for product

**Files to Create:**
- `backend/src/bom/bom.module.ts`
- `backend/src/bom/bom.service.ts`
- `backend/src/bom/bom.controller.ts`

**Deliverables:**
- ✅ BOM management API working
- ✅ BOM versioning functional
- ✅ Cost calculation working

---

#### Day 5: BOM Frontend

**Tasks:**
1. **BOM Management Frontend**
   - BOM list page
   - Create BOM form
   - BOM details page
   - BOM items table
   - BOM cost calculator
   - BOM version history

**Files to Create:**
- `frontend/app/dashboard/factory/bom/page.tsx`
- `frontend/app/dashboard/factory/bom/[id]/page.tsx`
- `frontend/components/factory/bom/BOMForm.tsx`
- `frontend/components/factory/bom/BOMItemsTable.tsx`
- `frontend/components/factory/bom/BOMCostCalculator.tsx`

**Deliverables:**
- ✅ BOM management UI complete

---

### Week 7: Work Orders & Production Lines

#### Day 1-2: Production Lines & Machines Backend

**Tasks:**
1. **Add Production Models to Schema**
   - ProductionLine model
   - Machine model
   - MachineMaintenance model
   - Shift model
   - Update Plant relations

2. **Create Production Lines Module**
   - ProductionLinesService
   - ProductionLinesController

3. **Create Machines Module**
   - MachinesService
   - MachinesController
   - MaintenanceService

**Files to Create:**
- `backend/src/production-lines/production-lines.module.ts`
- `backend/src/machines/machines.module.ts`

**Deliverables:**
- ✅ Production lines API working
- ✅ Machines API working

---

#### Day 3-5: Work Orders Backend

**Tasks:**
1. **Add Work Order Model to Schema**
   - WorkOrder model
   - Update Plant relations
   - Update Product relations
   - Update BOM relations

2. **Create Work Orders Module**
   - WorkOrdersService
   - WorkOrdersController
   - DTOs

3. **Implement Work Order Management**
   - Create work order
   - Work order scheduling
   - Assign work order
   - Start work order
   - Complete work order
   - Cancel work order
   - Create material request from work order

4. **Scheduling Logic**
   - Calculate production time
   - Check line capacity
   - Check machine availability
   - Generate schedule

**Files to Create:**
- `backend/src/work-orders/work-orders.module.ts`
- `backend/src/work-orders/work-orders.service.ts`
- `backend/src/work-orders/work-orders.controller.ts`

**Deliverables:**
- ✅ Work order API working
- ✅ Scheduling logic functional
- ✅ Material request integration

---

### Week 8 (Day 1-2): Work Orders Frontend

**Tasks:**
1. **Production Lines & Machines Frontend**
   - Production lines list
   - Machines list
   - Maintenance scheduling

2. **Work Orders Frontend**
   - Work order list page
   - Create work order form
   - Work order details page
   - Work order scheduler (Gantt chart)
   - Work order assignment
   - Progress tracking

**Files to Create:**
- `frontend/app/dashboard/factory/work-orders/page.tsx`
- `frontend/app/dashboard/factory/work-orders/[id]/page.tsx`
- `frontend/components/factory/work-orders/WorkOrderScheduler.tsx`

**Deliverables:**
- ✅ Production lines UI complete
- ✅ Work orders UI complete
- ✅ Scheduling visualization

---

### Phase 4 Deliverables Summary

- ✅ BOM management system
- ✅ Work order system
- ✅ Production lines management
- ✅ Machine management
- ✅ Scheduling system
- ✅ All frontend pages
- ✅ Material request integration

---

## 📅 Phase 5: Production Execution

**Duration:** 1.5 weeks  
**Goal:** Implement production order execution and material issue

### Week 8 (Day 3-5): Production Orders Backend

**Tasks:**
1. **Add Production Order Model to Schema**
   - ProductionOrder model
   - MaterialIssue model
   - Update WorkOrder relations
   - Update StockTransaction relations

2. **Create Production Orders Module**
   - ProductionOrdersService
   - ProductionOrdersController
   - MaterialIssueService
   - DTOs

3. **Implement Production Order Management**
   - Create production order from work order
   - Start production
   - Update production progress
   - Complete production
   - Cancel production

4. **Finished Goods Handling**
   - Create StockTransaction (type: RECEIPT) for finished goods
   - Update WarehouseStockBalance in dispatch warehouse
   - Update warehouse capacity
   - Create capacity alerts if needed
   - Create batch records for finished goods (if batch tracking enabled)
   - Transfer finished goods to dispatch warehouse

4. **Material Issue Logic**
   - Issue materials from warehouse
   - Batch selection (FIFO algorithm)
   - Validate batch availability and status
   - Create StockTransaction (type: ISSUE)
   - Update WarehouseStockBalance (decrease quantity)
   - Update Batch (increase consumedQuantity, decrease availableQuantity)
   - Update warehouse capacity
   - Material requirement calculation from BOM

5. **Stock Transaction Integration**
   - Create StockTransaction for each material issue
   - Link to MaterialIssue, Warehouse, Batch
   - Update WarehouseStockBalance
   - Maintain audit trail

**Files to Create:**
- `backend/src/production-orders/production-orders.module.ts`
- `backend/src/production-orders/production-orders.service.ts`
- `backend/src/production-orders/material-issue.service.ts`

**Deliverables:**
- ✅ Production order API working
- ✅ Material issue system functional
- ✅ Stock integration complete
- ✅ FIFO batch selection working
- ✅ StockTransaction creation for material issues
- ✅ Finished goods stock transaction creation
- ✅ Dispatch warehouse integration

---

### Week 9 (Day 1-3): Production Orders Frontend

**Tasks:**
1. **Production Order Frontend**
   - Production order list page
   - Create production order form
   - Production order details page
   - Start production interface
   - Production progress tracker
   - Complete production form

2. **Material Issue Frontend**
   - Material issue form
   - Batch selector
   - Material requirements display
   - Issue history

**Files to Create:**
- `frontend/app/dashboard/factory/production-orders/page.tsx`
- `frontend/app/dashboard/factory/production-orders/[id]/page.tsx`
- `frontend/components/factory/production-orders/MaterialIssueForm.tsx`
- `frontend/components/factory/production-orders/ProductionProgress.tsx`

**Deliverables:**
- ✅ Production order UI complete
- ✅ Material issue UI complete
- ✅ Progress tracking functional

---

### Phase 5 Deliverables Summary

- ✅ Production order system
- ✅ Material issue system
- ✅ Production tracking
- ✅ Stock integration
- ✅ All frontend pages
- ✅ End-to-end production flow

---

## 📅 Phase 6: Quality Control & Waste Management

**Duration:** 1 week  
**Goal:** Implement quality control and waste management

### Week 9 (Day 4-5): Quality Control Backend

**Tasks:**
1. **Add Quality Models to Schema**
   - QualityInspection model
   - Update ProductionOrder relations
   - Update Batch relations

2. **Create Quality Control Module**
   - QualityControlService
   - QualityControlController
   - DTOs

3. **Implement Quality Workflow**
   - Create inspection
   - Record inspection results
   - Approve inspection
   - Reject inspection
   - Defect tracking
   - Quality metrics calculation

**Files to Create:**
- `backend/src/quality-control/quality-control.module.ts`
- `backend/src/quality-control/quality-control.service.ts`

**Deliverables:**
- ✅ Quality control API working
- ✅ Inspection workflow functional

---

### Week 10 (Day 1-2): Waste Management Backend

**Tasks:**
1. **Add Waste Model to Schema**
   - WasteRecord model
   - Update ProductionOrder relations

2. **Create Waste Module**
   - WasteService
   - WasteController
   - DTOs

3. **Implement Waste Management**
   - Record waste
   - Waste analysis
   - Waste reports

**Files to Create:**
- `backend/src/waste/waste.module.ts`
- `backend/src/waste/waste.service.ts`

**Deliverables:**
- ✅ Waste management API working

---

### Week 10 (Day 3-5): Quality & Waste Frontend

**Tasks:**
1. **Quality Control Frontend**
   - Quality inspection list
   - Create inspection form
   - Inspection details page
   - Defect tracker
   - Quality metrics dashboard

2. **Waste Management Frontend**
   - Waste records list
   - Record waste form
   - Waste analysis charts
   - Waste reports

**Files to Create:**
- `frontend/app/dashboard/factory/quality/page.tsx`
- `frontend/app/dashboard/factory/waste/page.tsx`
- `frontend/components/factory/quality/QualityInspectionForm.tsx`
- `frontend/components/factory/quality/DefectTracker.tsx`

**Deliverables:**
- ✅ Quality control UI complete
- ✅ Waste management UI complete

---

### Phase 6 Deliverables Summary

- ✅ Quality control system
- ✅ Waste management system
- ✅ Defect tracking
- ✅ Quality metrics
- ✅ All frontend pages

---

## 📅 Phase 7: Costing & Reporting

**Duration:** 1 week  
**Goal:** Implement production costing and comprehensive reporting

### Week 11: Production Costing

#### Day 1-3: Costing Backend

**Tasks:**
1. **Add Production Cost Model to Schema**
   - ProductionCost model
   - Update ProductionOrder relations

2. **Create Production Costing Module**
   - ProductionCostingService
   - ProductionCostingController
   - DTOs

3. **Implement Cost Calculation**
   - Material cost calculation
   - Labor cost calculation
   - Overhead cost calculation
   - Machine cost calculation
   - Total cost calculation
   - Unit cost calculation
   - Cost analysis
   - Profitability analysis

**Files to Create:**
- `backend/src/production-costing/production-costing.module.ts`
- `backend/src/production-costing/production-costing.service.ts`

**Deliverables:**
- ✅ Costing API working
- ✅ Cost calculation accurate

---

#### Day 4-5: Costing Frontend

**Tasks:**
1. **Production Costing Frontend**
   - Cost calculator
   - Cost analysis table
   - Cost breakdown charts
   - Profitability report

**Files to Create:**
- `frontend/app/dashboard/factory/costing/page.tsx`
- `frontend/components/factory/costing/CostCalculator.tsx`
- `frontend/components/factory/costing/CostBreakdownChart.tsx`

**Deliverables:**
- ✅ Costing UI complete

---

### Week 12: Production Reports

#### Day 1-3: Reports Backend

**Tasks:**
1. **Create Production Reports Module**
   - ProductionReportsService
   - ProductionReportsController

2. **Implement Report Methods**
   - Production summary report
   - Efficiency report
   - Quality report
   - Waste report
   - Machine utilization report
   - Cost analysis report
   - Material flow report
   - Warehouse report

3. **Export Functionality**
   - Excel export
   - PDF export

**Files to Create:**
- `backend/src/production-reports/production-reports.module.ts`
- `backend/src/production-reports/production-reports.service.ts`

**Deliverables:**
- ✅ All reports API working
- ✅ Export functionality complete

---

#### Day 4-5: Reports Frontend

**Tasks:**
1. **Reports Dashboard**
   - Reports tabs
   - Report filters
   - Report tables
   - Report charts
   - Export buttons

**Files to Create:**
- `frontend/app/dashboard/factory/reports/page.tsx`
- `frontend/components/factory/reports/ProductionSummaryReport.tsx`
- `frontend/components/factory/reports/EfficiencyReport.tsx`
- `frontend/components/factory/reports/MaterialFlowReport.tsx`

**Deliverables:**
- ✅ Reports UI complete
- ✅ Export functionality working

---

### Phase 7 Deliverables Summary

- ✅ Production costing system
- ✅ Comprehensive reporting system
- ✅ Export functionality
- ✅ All frontend pages
- ✅ Analytics dashboard

---

## 📅 Phase 8: Advanced Features & Optimization

**Duration:** 1 week  
**Goal:** Add advanced features and optimize performance

### Week 13: Advanced Features

#### Day 1-2: Advanced Scheduling

**Tasks:**
1. **Enhanced Scheduling Algorithm**
   - Optimize work order scheduling
   - Consider machine availability
   - Consider material availability
   - Capacity planning
   - Conflict resolution

2. **Gantt Chart Enhancement**
   - Interactive Gantt chart
   - Drag and drop scheduling
   - Resource allocation view

**Deliverables:**
- ✅ Advanced scheduling working
- ✅ Enhanced Gantt chart

---

#### Day 3: Maintenance System

**Tasks:**
1. **Maintenance Scheduling**
   - Preventive maintenance scheduling
   - Maintenance reminders
   - Maintenance history
   - Downtime tracking

**Deliverables:**
- ✅ Maintenance system complete

---

#### Day 4-5: Performance Optimization

**Tasks:**
1. **Database Optimization**
   - Add missing indexes
   - Query optimization
   - Connection pooling

2. **Caching**
   - Cache warehouse stock
   - Cache capacity calculations
   - Cache reports

3. **API Optimization**
   - Pagination improvements
   - Response time optimization
   - Batch operations

**Deliverables:**
- ✅ Performance optimized
- ✅ Caching implemented

---

### Phase 8 Deliverables Summary

- ✅ Advanced scheduling
- ✅ Maintenance system
- ✅ Performance optimizations
- ✅ Caching implemented

---

## 📅 Phase 9: Testing & Documentation

**Duration:** 1 week  
**Goal:** Complete testing and documentation

### Week 14: Testing & Documentation

#### Day 1-2: Backend Testing

**Tasks:**
1. **Unit Tests**
   - Test all services
   - Test all controllers
   - Test business logic

2. **Integration Tests**
   - Test API endpoints
   - Test database operations
   - Test multi-tenant isolation

3. **E2E Tests**
   - Test complete workflows
   - Test material flow
   - Test production flow

**Deliverables:**
- ✅ All tests passing
- ✅ Test coverage >80%

---

#### Day 3: Frontend Testing

**Tasks:**
1. **Component Tests**
   - Test all components
   - Test user interactions

2. **E2E Tests**
   - Test user workflows
   - Test approval processes

**Deliverables:**
- ✅ Frontend tests complete

---

#### Day 4-5: Documentation

**Tasks:**
1. **API Documentation**
   - Swagger/OpenAPI documentation
   - Endpoint descriptions
   - Request/Response examples

2. **User Documentation**
   - User guides
   - Admin guides
   - Training materials

3. **Technical Documentation**
   - Architecture documentation
   - Database schema documentation
   - Deployment guide

**Deliverables:**
- ✅ Complete documentation
- ✅ User guides ready

---

### Phase 9 Deliverables Summary

- ✅ All tests passing
- ✅ Complete documentation
- ✅ Training materials ready
- ✅ System ready for production

---

## 📊 Overall Timeline Summary

| Phase | Duration | Key Deliverables |
|-------|----------|------------------|
| Phase 1 | 2 weeks | Warehouse Management |
| Phase 2 | 2 weeks | Plant Management & Material Flow |
| Phase 3 | 1.5 weeks | Receiving & Batch Tracking |
| Phase 4 | 2 weeks | BOM & Work Orders |
| Phase 5 | 1.5 weeks | Production Execution |
| Phase 6 | 1 week | Quality & Waste |
| Phase 7 | 1 week | Costing & Reports |
| Phase 8 | 1 week | Advanced Features |
| Phase 9 | 1 week | Testing & Documentation |
| **Total** | **12-14 weeks** | **Complete Factory Management System** |

---

## ✅ Success Criteria

### Functional Requirements
- ✅ Complete warehouse management
- ✅ Material flow from supplier to customer
- ✅ Batch/lot tracking throughout
- ✅ Production planning and execution
- ✅ Quality control workflow
- ✅ Waste tracking
- ✅ Production costing
- ✅ Comprehensive reporting

### Non-Functional Requirements
- ✅ Multi-tenant support
- ✅ RBAC integration
- ✅ Performance optimized
- ✅ Mobile responsive
- ✅ Export capabilities
- ✅ Real-time updates

### Business Requirements
- ✅ Complete material traceability
- ✅ Accurate cost tracking
- ✅ Quality improvement tracking
- ✅ Waste reduction insights
- ✅ Production efficiency monitoring

---

## 📝 Implementation Checklist

### Critical Integration Points

- [ ] StockTransaction creation for all factory operations
- [ ] WarehouseStockBalance updates on all stock movements
- [ ] Capacity calculation and alert system
- [ ] Batch FIFO selection algorithm
- [ ] Reserved quantity management
- [ ] Finished goods transfer to dispatch warehouse
- [ ] Permission system integration
- [ ] Multi-tenant isolation verification

### Testing Requirements

1. **Unit Tests**
   - All service methods
   - Business logic (FIFO, capacity calculation, reservations)
   - Validation rules

2. **Integration Tests**
   - Complete material flow (receiving → production → dispatch)
   - StockTransaction creation and updates
   - WarehouseStockBalance synchronization
   - Capacity alert generation

3. **E2E Tests**
   - Material request approval workflow
   - Material transfer and receipt
   - Production order execution
   - Batch consumption tracking
   - Capacity management

### Key Dependencies

- Existing StockTransaction service (for creating transactions)
- Existing StockBalance service (for reference, factory uses WarehouseStockBalance)
- Existing Location model (warehouses and plants link to locations)
- Existing Product model (all factory operations use products)
- Existing User model (for all user relations)
- Existing PurchaseOrder model (for receiving integration)
- Existing Supplier model (for receiving integration)

---

**Document Version:** 1.1  
**Last Updated:** 2025-01-XX  
**Related Documents:**
- FACTORY_MANAGEMENT_DATABASE_SCHEMA.md
- FACTORY_MANAGEMENT_IMPLEMENTATION.md

