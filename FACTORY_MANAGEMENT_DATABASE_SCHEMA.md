# 🏭 Factory Management System - Complete Database Schema

## 📋 Table of Contents
1. [Overview](#overview)
2. [Enums](#enums)
3. [Core Models](#core-models)
4. [Warehouse Management Models](#warehouse-management-models)
5. [Plant Management Models](#plant-management-models)
6. [Production Models](#production-models)
7. [Material Flow Models](#material-flow-models)
8. [Quality Control Models](#quality-control-models)
9. [Costing & Reporting Models](#costing--reporting-models)
10. [Updated Existing Models](#updated-existing-models)
11. [Relationships Diagram](#relationships-diagram)

---

## 🎯 Overview

This document contains the complete database schema for converting the existing **Retailer Inventory Management System** into a **Factory Management System**.

### Conversion Strategy

This schema extends and transforms the existing database to support factory management operations:

**Existing Models (Extended):**
- `Location` → Extended with `warehouses` and `plants` relations
- `Product` → Extended with factory-related relations (BOM, batches, production orders)
- `User` → Extended with factory management roles (warehouse manager, plant manager, etc.)
- `StockTransaction` → Extended with factory operation types (RECEIPT, ISSUE, TRANSFER)
- `PurchaseOrder` → Extended with receiving relations
- `Supplier` → Extended with receiving and batch relations

**New Models (Added):**
- `Warehouse` - Storage and dispatch warehouses
- `WarehouseZone` - Zones within warehouses
- `WarehouseStockBalance` - Stock tracking by warehouse, zone, and batch
- `WarehouseCapacityAlert` - Capacity monitoring alerts
- `Plant` - Production facilities
- `Batch` - Batch/lot tracking
- `MaterialRequest` - Material requests from plants
- `MaterialTransfer` - Material transfers between warehouses/plants
- `ReceivingRecord` - Material receiving from suppliers
- `ProductionLine`, `Machine`, `Shift` - Production infrastructure
- `BillOfMaterials`, `WorkOrder`, `ProductionOrder` - Production planning and execution
- `QualityInspection`, `WasteRecord` - Quality and waste management
- `ProductionCost` - Production costing

**Current Implementation Status:**
- ✅ Warehouse models (Warehouse, WarehouseZone, WarehouseStockBalance, WarehouseCapacityAlert)
- ✅ Batch model (minimal implementation)
- ✅ Location model extended
- ✅ User model extended
- ⏳ Remaining models to be added in subsequent phases

This document includes:
- Warehouse Management (Storage & Dispatch) ✅
- Plant Management 📋
- Material Flow & Transfers 📋
- Batch/Lot Tracking 📋
- Warehouse Capacity & Zoning ✅
- Production Operations 📋
- Quality Control 📋
- Costing & Reporting 📋

---

## 📊 Enums

```prisma
// ============================================
// WAREHOUSE ENUMS
// ============================================

enum WarehouseType {
  STORAGE      // For raw materials and packaging
  DISPATCH     // For finished goods
}

enum WarehouseStatus {
  ACTIVE
  INACTIVE
  MAINTENANCE
  FULL
}

enum ZoneType {
  RAW_MATERIALS
  PACKAGING
  FINISHED_GOODS
  QUARANTINE
  REJECTED
  TEMPORARY
}

enum MaterialRequestStatus {
  DRAFT
  PENDING_APPROVAL
  APPROVED
  PARTIALLY_RELEASED
  RELEASED
  REJECTED
  CANCELLED
}

enum MaterialTransferStatus {
  PENDING
  IN_TRANSIT
  RECEIVED
  PARTIALLY_RECEIVED
  REJECTED
  CANCELLED
}

enum ReceivingStatus {
  PENDING
  IN_PROGRESS
  RECEIVED
  PARTIALLY_RECEIVED
  QUALITY_CHECK
  ACCEPTED
  REJECTED
}

// ============================================
// PRODUCTION ENUMS
// ============================================

enum WorkOrderStatus {
  DRAFT
  PLANNED
  IN_PROGRESS
  ON_HOLD
  COMPLETED
  CANCELLED
}

enum ProductionOrderStatus {
  PENDING
  SCHEDULED
  IN_PROGRESS
  QUALITY_CHECK
  COMPLETED
  CANCELLED
  ON_HOLD
}

enum QualityStatus {
  PENDING
  PASSED
  FAILED
  CONDITIONAL
  REJECTED
}

enum BOMStatus {
  DRAFT
  ACTIVE
  OBSOLETE
  ARCHIVED
}

// ============================================
// MACHINE ENUMS
// ============================================

enum MachineStatus {
  OPERATIONAL
  MAINTENANCE
  BREAKDOWN
  IDLE
  RETIRED
}

enum MaintenanceType {
  PREVENTIVE
  CORRECTIVE
  EMERGENCY
  SCHEDULED
}

enum MaintenanceStatus {
  SCHEDULED
  IN_PROGRESS
  COMPLETED
  OVERDUE
  CANCELLED
}

// ============================================
// SHIFT ENUMS
// ============================================

enum ShiftType {
  MORNING
  AFTERNOON
  NIGHT
  OVERTIME
}

// ============================================
// WASTE ENUMS
// ============================================

enum WasteType {
  RAW_MATERIAL
  WIP
  FINISHED_GOOD
  PACKAGING
  OTHER
}

// ============================================
// BATCH/ LOT ENUMS
// ============================================

enum BatchStatus {
  ACTIVE
  QUARANTINE
  REJECTED
  EXPIRED
  CONSUMED
}

// ============================================
// CAPACITY ENUMS
// ============================================

enum CapacityAlertLevel {
  NORMAL
  WARNING      // 70-85% capacity
  CRITICAL     // 85-95% capacity
  FULL         // >95% capacity
}
```

---

## 🏗️ Core Models

### 1. Warehouse Model

```prisma
model Warehouse {
  id              String          @id @default(uuid())
  name            String
  code            String          @unique
  warehouseType   WarehouseType   @map("warehouse_type")
  locationId      String          @map("location_id")
  address         String?
  contactPerson   String?         @map("contact_person")
  contactPhone     String?        @map("contact_phone")
  contactEmail    String?         @map("contact_email")
  
  // Capacity Management
  totalCapacity   Float           @map("total_capacity") // in cubic meters or units
  usedCapacity    Float           @default(0) @map("used_capacity")
  availableCapacity Float         @map("available_capacity") // Calculated field
  capacityUnit    String          @default("CUBIC_METER") @map("capacity_unit")
  
  // Status
  status          WarehouseStatus @default(ACTIVE)
  isActive        Boolean         @default(true) @map("is_active")
  
  // Manager Assignment
  managerId       String?         @map("manager_id")
  
  // Metadata
  description     String?
  notes           String?
  createdAt       DateTime        @default(now()) @map("created_at")
  updatedAt       DateTime        @updatedAt @map("updated_at")
  
  // Relations
  location        Location        @relation(fields: [locationId], references: [id])
  manager         User?           @relation("WarehouseManager", fields: [managerId], references: [id])
  zones           WarehouseZone[]
  batches         Batch[]
  materialRequests MaterialRequest[]
  materialTransfers MaterialTransfer[] @relation("SourceWarehouse")
  materialTransfersReceived MaterialTransfer[] @relation("DestinationWarehouse")
  receivingRecords ReceivingRecord[]
  stockBalances   WarehouseStockBalance[]
  capacityAlerts  WarehouseCapacityAlert[]
  
  @@index([locationId])
  @@index([warehouseType])
  @@index([status])
  @@index([managerId])
  @@index([isActive])
  @@map("warehouses")
}
```

### 2. Warehouse Zone Model

```prisma
model WarehouseZone {
  id              String      @id @default(uuid())
  warehouseId     String      @map("warehouse_id")
  name            String
  code            String
  zoneType        ZoneType    @map("zone_type")
  description     String?
  
  // Capacity
  totalCapacity   Float       @map("total_capacity")
  usedCapacity    Float       @default(0) @map("used_capacity")
  availableCapacity Float     @map("available_capacity")
  
  // Status
  isActive        Boolean      @default(true) @map("is_active")
  
  // Metadata
  temperature     Float?      // For temperature-sensitive zones
  humidity        Float?      // For humidity-sensitive zones
  notes           String?
  createdAt       DateTime    @default(now()) @map("created_at")
  updatedAt       DateTime    @updatedAt @map("updated_at")
  
  warehouse       Warehouse   @relation(fields: [warehouseId], references: [id], onDelete: Cascade)
  batches         Batch[]
  stockBalances   WarehouseStockBalance[]
  
  @@unique([warehouseId, code])
  @@index([warehouseId])
  @@index([zoneType])
  @@index([isActive])
  @@map("warehouse_zones")
}
```

### 3. Plant Model

```prisma
model Plant {
  id              String   @id @default(uuid())
  name            String
  code            String   @unique
  locationId      String   @map("location_id")
  address         String?
  contactPerson   String?  @map("contact_person")
  contactPhone    String?  @map("contact_phone")
  contactEmail    String?  @map("contact_email")
  
  // Manager Assignment
  managerId       String?  @map("manager_id")
  
  // Status
  isActive        Boolean  @default(true) @map("is_active")
  
  // Metadata
  description     String?
  notes           String?
  createdAt       DateTime @default(now()) @map("created_at")
  updatedAt       DateTime @updatedAt @map("updated_at")
  
  // Relations
  location        Location @relation(fields: [locationId], references: [id])
  manager         User?    @relation("PlantManager", fields: [managerId], references: [id])
  productionLines ProductionLine[]
  materialRequests MaterialRequest[]
  workOrders      WorkOrder[]
  
  @@index([locationId])
  @@index([managerId])
  @@index([isActive])
  @@map("plants")
}
```

### 4. Batch/Lot Model

```prisma
model Batch {
  id              String      @id @default(uuid())
  batchNumber     String      @unique @map("batch_number")
  productId       String      @map("product_id")
  warehouseId     String?     @map("warehouse_id")
  zoneId          String?     @map("zone_id")
  
  // Batch Information
  quantity        Float
  receivedQuantity Float      @default(0) @map("received_quantity")
  availableQuantity Float     @map("available_quantity") // Calculated
  consumedQuantity Float      @default(0) @map("consumed_quantity")
  
  // Dates
  manufacturingDate DateTime? @map("manufacturing_date")
  expiryDate      DateTime?   @map("expiry_date")
  receivedDate    DateTime    @map("received_date")
  
  // Source Information
  supplierId      String?     @map("supplier_id")
  purchaseOrderId String?     @map("purchase_order_id")
  receivingRecordId String?   @map("receiving_record_id")
  
  // Status
  status          BatchStatus @default(ACTIVE)
  
  // Quality Information
  qualityStatus   QualityStatus? @map("quality_status")
  qualityCheckedBy String?    @map("quality_checked_by")
  qualityCheckedAt DateTime?  @map("quality_checked_at")
  
  // Metadata
  notes           String?
  createdAt       DateTime    @default(now()) @map("created_at")
  updatedAt       DateTime    @updatedAt @map("updated_at")
  
  // Relations
  product         Product     @relation(fields: [productId], references: [id])
  warehouse       Warehouse?  @relation(fields: [warehouseId], references: [id])
  zone            WarehouseZone? @relation(fields: [zoneId], references: [id])
  supplier        Supplier?   @relation(fields: [supplierId], references: [id])
  purchaseOrder   PurchaseOrder? @relation(fields: [purchaseOrderId], references: [id])
  receivingRecord ReceivingRecord? @relation(fields: [receivingRecordId], references: [id])
  qualityChecker  User?       @relation("BatchQualityChecker", fields: [qualityCheckedBy], references: [id])
  materialIssues  MaterialIssue[]
  materialTransfers MaterialTransferItem[]
  stockBalances   WarehouseStockBalance[]
  
  @@index([productId])
  @@index([warehouseId])
  @@index([zoneId])
  @@index([batchNumber])
  @@index([status])
  @@index([expiryDate])
  @@map("batches")
}
```

### 5. Warehouse Stock Balance Model

```prisma
model WarehouseStockBalance {
  id              String   @id @default(uuid())
  warehouseId     String   @map("warehouse_id")
  zoneId          String?  @map("zone_id")
  productId       String   @map("product_id")
  batchId         String?  @map("batch_id")
  quantity        Float
  reservedQuantity Float   @default(0) @map("reserved_quantity") // Reserved for material requests
  availableQuantity Float  @map("available_quantity") // Calculated: quantity - reservedQuantity
  lastUpdated     DateTime @default(now()) @map("last_updated")
  
  warehouse       Warehouse @relation(fields: [warehouseId], references: [id], onDelete: Cascade)
  zone            WarehouseZone? @relation(fields: [zoneId], references: [id])
  product         Product  @relation(fields: [productId], references: [id], onDelete: Cascade)
  batch           Batch?   @relation(fields: [batchId], references: [id])
  
  @@unique([warehouseId, zoneId, productId, batchId])
  @@index([warehouseId])
  @@index([zoneId])
  @@index([productId])
  @@index([batchId])
  @@map("warehouse_stock_balances")
}
```

---

## 📦 Warehouse Management Models

### 6. Material Request Model

```prisma
model MaterialRequest {
  id              String                @id @default(uuid())
  requestNumber   String                @unique @map("request_number")
  plantId         String                @map("plant_id")
  warehouseId     String                @map("warehouse_id") // Source warehouse (storage)
  workOrderId     String?               @map("work_order_id")
  productionOrderId String?            @map("production_order_id")
  
  // Request Details
  requestedDate   DateTime              @map("requested_date")
  requiredDate    DateTime              @map("required_date")
  priority        Int                   @default(5) // 1-10, 1 being highest
  
  // Status
  status          MaterialRequestStatus @default(DRAFT)
  
  // Approval
  requestedBy     String                @map("requested_by")
  approvedBy      String?               @map("approved_by")
  approvedAt      DateTime?            @map("approved_at")
  rejectedBy      String?              @map("rejected_by")
  rejectedAt      DateTime?            @map("rejected_at")
  rejectionReason String?               @map("rejection_reason")
  
  // Release
  releasedBy      String?              @map("released_by")
  releasedAt      DateTime?           @map("released_at")
  
  // Metadata
  notes           String?
  createdAt       DateTime             @default(now()) @map("created_at")
  updatedAt       DateTime             @updatedAt @map("updated_at")
  
  // Relations
  plant           Plant                @relation(fields: [plantId], references: [id])
  warehouse       Warehouse            @relation(fields: [warehouseId], references: [id])
  workOrder       WorkOrder?           @relation(fields: [workOrderId], references: [id])
  productionOrder ProductionOrder?     @relation(fields: [productionOrderId], references: [id])
  requester       User                 @relation("MaterialRequester", fields: [requestedBy], references: [id])
  approver        User?                @relation("MaterialApprover", fields: [approvedBy], references: [id])
  rejecter        User?                @relation("MaterialRejecter", fields: [rejectedBy], references: [id])
  releaser        User?                @relation("MaterialReleaser", fields: [releasedBy], references: [id])
  items           MaterialRequestItem[]
  transfers       MaterialTransfer[]
  
  @@index([plantId])
  @@index([warehouseId])
  @@index([workOrderId])
  @@index([status])
  @@index([requestedDate])
  @@index([requestedBy])
  @@map("material_requests")
}
```

### 7. Material Request Item Model

```prisma
model MaterialRequestItem {
  id              String   @id @default(uuid())
  requestId       String   @map("request_id")
  productId       String   @map("product_id")
  requestedQuantity Float  @map("requested_quantity")
  approvedQuantity Float?  @map("approved_quantity")
  releasedQuantity Float   @default(0) @map("released_quantity")
  unit            String?
  notes           String?
  createdAt       DateTime @default(now()) @map("created_at")
  updatedAt       DateTime @updatedAt @map("updated_at")
  
  request         MaterialRequest @relation(fields: [requestId], references: [id], onDelete: Cascade)
  product         Product          @relation(fields: [productId], references: [id])
  
  @@index([requestId])
  @@index([productId])
  @@map("material_request_items")
}
```

### 8. Material Transfer Model

```prisma
model MaterialTransfer {
  id              String                @id @default(uuid())
  transferNumber  String                @unique @map("transfer_number")
  materialRequestId String?             @map("material_request_id")
  sourceWarehouseId String              @map("source_warehouse_id")
  destinationWarehouseId String         @map("destination_warehouse_id")
  plantId         String?               @map("plant_id")
  
  // Transfer Details
  transferDate    DateTime              @map("transfer_date")
  expectedDeliveryDate DateTime?       @map("expected_delivery_date")
  actualDeliveryDate DateTime?         @map("actual_delivery_date")
  
  // Status
  status          MaterialTransferStatus @default(PENDING)
  
  // Personnel
  initiatedBy     String                @map("initiated_by")
  receivedBy     String?                @map("received_by")
  receivedAt     DateTime?             @map("received_at")
  
  // Metadata
  notes           String?
  createdAt       DateTime             @default(now()) @map("created_at")
  updatedAt       DateTime             @updatedAt @map("updated_at")
  
  // Relations
  materialRequest MaterialRequest?      @relation(fields: [materialRequestId], references: [id])
  sourceWarehouse Warehouse             @relation("SourceWarehouse", fields: [sourceWarehouseId], references: [id])
  destinationWarehouse Warehouse        @relation("DestinationWarehouse", fields: [destinationWarehouseId], references: [id])
  plant           Plant?                @relation(fields: [plantId], references: [id])
  initiator       User                  @relation("TransferInitiator", fields: [initiatedBy], references: [id])
  receiver        User?                 @relation("TransferReceiver", fields: [receivedBy], references: [id])
  items           MaterialTransferItem[]
  stockTransactions StockTransaction[]
  
  @@index([materialRequestId])
  @@index([sourceWarehouseId])
  @@index([destinationWarehouseId])
  @@index([plantId])
  @@index([status])
  @@index([transferDate])
  @@map("material_transfers")
}
```

### 9. Material Transfer Item Model

```prisma
model MaterialTransferItem {
  id              String   @id @default(uuid())
  transferId     String   @map("transfer_id")
  productId       String   @map("product_id")
  batchId         String?  @map("batch_id")
  quantity        Float
  receivedQuantity Float   @default(0) @map("received_quantity")
  notes           String?
  createdAt       DateTime @default(now()) @map("created_at")
  updatedAt       DateTime @updatedAt @map("updated_at")
  
  transfer       MaterialTransfer @relation(fields: [transferId], references: [id], onDelete: Cascade)
  product        Product          @relation(fields: [productId], references: [id])
  batch          Batch?           @relation(fields: [batchId], references: [id])
  
  @@index([transferId])
  @@index([productId])
  @@index([batchId])
  @@map("material_transfer_items")
}
```

### 10. Receiving Record Model

```prisma
model ReceivingRecord {
  id              String          @id @default(uuid())
  receivingNumber String          @unique @map("receiving_number")
  warehouseId     String          @map("warehouse_id")
  purchaseOrderId String?         @map("purchase_order_id")
  supplierId     String?         @map("supplier_id")
  
  // Receiving Details
  receivedDate    DateTime        @map("received_date")
  expectedDate    DateTime?      @map("expected_date")
  
  // Status
  status          ReceivingStatus @default(PENDING)
  
  // Personnel
  receivedBy      String          @map("received_by")
  qualityCheckedBy String?        @map("quality_checked_by")
  qualityCheckedAt DateTime?     @map("quality_checked_at")
  acceptedBy      String?         @map("accepted_by")
  acceptedAt      DateTime?       @map("accepted_at")
  rejectedBy      String?         @map("rejected_by")
  rejectedAt      DateTime?       @map("rejected_at")
  rejectionReason String?         @map("rejection_reason")
  
  // Metadata
  notes           String?
  createdAt       DateTime        @default(now()) @map("created_at")
  updatedAt       DateTime        @updatedAt @map("updated_at")
  
  // Relations
  warehouse       Warehouse       @relation(fields: [warehouseId], references: [id])
  purchaseOrder   PurchaseOrder?  @relation(fields: [purchaseOrderId], references: [id])
  supplier        Supplier?       @relation(fields: [supplierId], references: [id])
  receiver        User            @relation("MaterialReceiver", fields: [receivedBy], references: [id])
  qualityChecker  User?           @relation("ReceivingQualityChecker", fields: [qualityCheckedBy], references: [id])
  accepter        User?           @relation("MaterialAccepter", fields: [acceptedBy], references: [id])
  rejecter        User?           @relation("ReceivingRejecter", fields: [rejectedBy], references: [id])
  items           ReceivingItem[]
  batches         Batch[]
  stockTransactions StockTransaction[]
  
  @@index([warehouseId])
  @@index([purchaseOrderId])
  @@index([supplierId])
  @@index([status])
  @@index([receivedDate])
  @@map("receiving_records")
}
```

### 11. Receiving Item Model

```prisma
model ReceivingItem {
  id              String   @id @default(uuid())
  receivingRecordId String @map("receiving_record_id")
  productId       String   @map("product_id")
  expectedQuantity Float   @map("expected_quantity")
  receivedQuantity Float   @map("received_quantity")
  acceptedQuantity Float   @default(0) @map("accepted_quantity")
  rejectedQuantity Float   @default(0) @map("rejected_quantity")
  unit            String?
  notes           String?
  createdAt       DateTime @default(now()) @map("created_at")
  updatedAt       DateTime @updatedAt @map("updated_at")
  
  receivingRecord ReceivingRecord @relation(fields: [receivingRecordId], references: [id], onDelete: Cascade)
  product         Product         @relation(fields: [productId], references: [id])
  
  @@index([receivingRecordId])
  @@index([productId])
  @@map("receiving_items")
}
```

### 12. Warehouse Capacity Alert Model

```prisma
model WarehouseCapacityAlert {
  id              String            @id @default(uuid())
  warehouseId     String            @map("warehouse_id")
  zoneId          String?           @map("zone_id")
  alertLevel      CapacityAlertLevel @map("alert_level")
  currentCapacity Float             @map("current_capacity") // Percentage
  currentUsed     Float             @map("current_used")
  currentAvailable Float            @map("current_available")
  threshold       Float             // Percentage threshold that triggered alert
  message         String?
  isResolved      Boolean           @default(false) @map("is_resolved")
  resolvedBy      String?          @map("resolved_by")
  resolvedAt      DateTime?        @map("resolved_at")
  createdAt       DateTime          @default(now()) @map("created_at")
  
  warehouse       Warehouse         @relation(fields: [warehouseId], references: [id], onDelete: Cascade)
  zone            WarehouseZone?   @relation(fields: [zoneId], references: [id])
  resolver        User?             @relation("AlertResolver", fields: [resolvedBy], references: [id])
  
  @@index([warehouseId])
  @@index([zoneId])
  @@index([alertLevel])
  @@index([isResolved])
  @@index([createdAt])
  @@map("warehouse_capacity_alerts")
}
```

---

## 🏭 Plant Management Models

### 13. Production Line Model

```prisma
model ProductionLine {
  id              String   @id @default(uuid())
  name            String
  code            String   @unique
  plantId         String   @map("plant_id")
  description     String?
  capacity        Float    // Units per hour
  efficiency      Float    @default(100) // Percentage
  isActive        Boolean  @default(true) @map("is_active")
  createdAt       DateTime @default(now()) @map("created_at")
  updatedAt       DateTime @updatedAt @map("updated_at")
  
  plant           Plant    @relation(fields: [plantId], references: [id], onDelete: Cascade)
  workOrders      WorkOrder[]
  productionOrders ProductionOrder[]
  machines        Machine[]
  
  @@index([plantId])
  @@index([isActive])
  @@map("production_lines")
}
```

### 14. Machine Model

```prisma
model Machine {
  id              String        @id @default(uuid())
  name            String
  code            String        @unique
  machineType     String        @map("machine_type")
  manufacturer    String?
  model           String?
  serialNumber     String?       @unique @map("serial_number")
  productionLineId String?       @map("production_line_id")
  locationId      String        @map("location_id")
  purchaseDate    DateTime?     @map("purchase_date")
  warrantyExpiry  DateTime?      @map("warranty_expiry")
  status          MachineStatus @default(OPERATIONAL)
  capacity        Float?        // Units per hour
  efficiency      Float?        @default(100) // Percentage
  lastMaintenance DateTime?     @map("last_maintenance")
  nextMaintenance DateTime?     @map("next_maintenance")
  notes           String?
  isActive        Boolean       @default(true) @map("is_active")
  createdAt       DateTime      @default(now()) @map("created_at")
  updatedAt       DateTime      @updatedAt @map("updated_at")
  
  productionLine  ProductionLine? @relation(fields: [productionLineId], references: [id])
  location        Location        @relation(fields: [locationId], references: [id])
  maintenanceRecords MachineMaintenance[]
  workOrders      WorkOrder[]
  
  @@index([productionLineId])
  @@index([locationId])
  @@index([status])
  @@index([isActive])
  @@map("machines")
}
```

### 15. Machine Maintenance Model

```prisma
model MachineMaintenance {
  id              String            @id @default(uuid())
  machineId       String            @map("machine_id")
  maintenanceType MaintenanceType   @map("maintenance_type")
  scheduledDate   DateTime          @map("scheduled_date")
  completedDate   DateTime?         @map("completed_date")
  status          MaintenanceStatus @default(SCHEDULED)
  description     String?
  cost            Decimal?          @db.Decimal(10, 2)
  technician      String?
  notes           String?
  performedBy     String?           @map("performed_by")
  createdAt       DateTime          @default(now()) @map("created_at")
  updatedAt       DateTime          @updatedAt @map("updated_at")
  
  machine         Machine           @relation(fields: [machineId], references: [id], onDelete: Cascade)
  performer       User?             @relation("MaintenancePerformer", fields: [performedBy], references: [id])
  
  @@index([machineId])
  @@index([status])
  @@index([scheduledDate])
  @@map("machine_maintenance")
}
```

### 16. Shift Model

```prisma
model Shift {
  id              String    @id @default(uuid())
  name            String
  shiftType       ShiftType @map("shift_type")
  startTime       String    @map("start_time") // HH:mm format
  endTime         String    @map("end_time") // HH:mm format
  breakDuration   Int       @default(0) @map("break_duration") // minutes
  isActive        Boolean   @default(true) @map("is_active")
  createdAt       DateTime  @default(now()) @map("created_at")
  updatedAt       DateTime  @updatedAt @map("updated_at")
  
  workOrders      WorkOrder[]
  productionOrders ProductionOrder[]
  
  @@index([isActive])
  @@map("shifts")
}
```

---

## 🏗️ Production Models

### 17. Bill of Materials Model

```prisma
model BillOfMaterials {
  id              String    @id @default(uuid())
  productId       String    @map("product_id")
  version         String    @default("1.0")
  name            String
  description     String?
  status          BOMStatus @default(DRAFT)
  effectiveDate   DateTime? @map("effective_date")
  expiryDate      DateTime? @map("expiry_date")
  totalCost       Decimal?  @map("total_cost") @db.Decimal(10, 2)
  createdBy       String    @map("created_by")
  approvedBy      String?   @map("approved_by")
  approvedAt      DateTime? @map("approved_at")
  createdAt       DateTime  @default(now()) @map("created_at")
  updatedAt       DateTime  @updatedAt @map("updated_at")
  
  product         Product   @relation(fields: [productId], references: [id], onDelete: Cascade)
  creator         User      @relation("BOMCreator", fields: [createdBy], references: [id])
  approver        User?     @relation("BOMApprover", fields: [approvedBy], references: [id])
  bomItems        BOMItem[]
  workOrders      WorkOrder[]
  
  @@unique([productId, version])
  @@index([productId])
  @@index([status])
  @@index([createdBy])
  @@map("bill_of_materials")
}
```

### 18. BOM Item Model

```prisma
model BOMItem {
  id              String   @id @default(uuid())
  bomId           String   @map("bom_id")
  componentProductId String @map("component_product_id")
  quantity        Float
  unitCost        Decimal? @map("unit_cost") @db.Decimal(10, 2)
  totalCost       Decimal? @map("total_cost") @db.Decimal(10, 2)
  wastePercentage Float    @default(0) @map("waste_percentage")
  sequence        Int?     // Order in production process
  notes           String?
  createdAt       DateTime  @default(now()) @map("created_at")
  updatedAt       DateTime  @updatedAt @map("updated_at")
  
  bom             BillOfMaterials @relation(fields: [bomId], references: [id], onDelete: Cascade)
  componentProduct Product        @relation(fields: [componentProductId], references: [id])
  
  @@index([bomId])
  @@index([componentProductId])
  @@map("bom_items")
}
```

### 19. Work Order Model

```prisma
model WorkOrder {
  id              String          @id @default(uuid())
  workOrderNumber String          @unique @map("work_order_number")
  plantId         String          @map("plant_id")
  productId       String          @map("product_id")
  bomId           String?         @map("bom_id")
  productionLineId String?       @map("production_line_id")
  machineId       String?         @map("machine_id")
  shiftId         String?         @map("shift_id")
  quantity        Float
  plannedStartDate DateTime       @map("planned_start_date")
  plannedEndDate   DateTime       @map("planned_end_date")
  actualStartDate  DateTime?      @map("actual_start_date")
  actualEndDate    DateTime?      @map("actual_end_date")
  status          WorkOrderStatus @default(DRAFT)
  priority        Int             @default(5) // 1-10, 1 being highest
  notes           String?
  createdBy       String          @map("created_by")
  assignedTo      String?         @map("assigned_to")
  completedBy     String?         @map("completed_by")
  completedAt     DateTime?       @map("completed_at")
  createdAt       DateTime        @default(now()) @map("created_at")
  updatedAt       DateTime        @updatedAt @map("updated_at")
  
  plant           Plant           @relation(fields: [plantId], references: [id])
  product         Product         @relation(fields: [productId], references: [id])
  bom             BillOfMaterials? @relation(fields: [bomId], references: [id])
  productionLine  ProductionLine?  @relation(fields: [productionLineId], references: [id])
  machine          Machine?         @relation(fields: [machineId], references: [id])
  shift            Shift?          @relation(fields: [shiftId], references: [id])
  creator          User            @relation("WorkOrderCreator", fields: [createdBy], references: [id])
  assignee         User?           @relation("WorkOrderAssignee", fields: [assignedTo], references: [id])
  completer        User?           @relation("WorkOrderCompleter", fields: [completedBy], references: [id])
  productionOrders ProductionOrder[]
  materialRequests MaterialRequest[]
  qualityInspections QualityInspection[]
  
  @@index([plantId])
  @@index([productId])
  @@index([bomId])
  @@index([productionLineId])
  @@index([status])
  @@index([plannedStartDate])
  @@index([createdBy])
  @@map("work_orders")
}
```

### 20. Production Order Model

```prisma
model ProductionOrder {
  id              String                @id @default(uuid())
  productionOrderNumber String          @unique @map("production_order_number")
  workOrderId     String                @map("work_order_id")
  productId       String                @map("product_id")
  productionLineId String?             @map("production_line_id")
  shiftId         String?              @map("shift_id")
  plannedQuantity Float                @map("planned_quantity")
  actualQuantity  Float?              @map("actual_quantity")
  goodQuantity    Float?              @map("good_quantity")
  rejectedQuantity Float?             @map("rejected_quantity")
  wasteQuantity   Float?             @map("waste_quantity")
  status          ProductionOrderStatus @default(PENDING)
  startTime       DateTime?            @map("start_time")
  endTime         DateTime?            @map("end_time")
  notes           String?
  createdBy       String               @map("created_by")
  startedBy       String?             @map("started_by")
  completedBy     String?             @map("completed_by")
  completedAt     DateTime?           @map("completed_at")
  createdAt       DateTime             @default(now()) @map("created_at")
  updatedAt       DateTime             @updatedAt @map("updated_at")
  
  workOrder       WorkOrder            @relation(fields: [workOrderId], references: [id])
  product         Product              @relation(fields: [productId], references: [id])
  productionLine  ProductionLine?      @relation(fields: [productionLineId], references: [id])
  shift           Shift?               @relation(fields: [shiftId], references: [id])
  creator         User                 @relation("ProductionOrderCreator", fields: [createdBy], references: [id])
  starter         User?                @relation("ProductionOrderStarter", fields: [startedBy], references: [id])
  completer       User?                @relation("ProductionOrderCompleter", fields: [completedBy], references: [id])
  materialIssues  MaterialIssue[]
  materialRequests MaterialRequest[]
  qualityInspections QualityInspection[]
  wasteRecords    WasteRecord[]
  stockTransactions StockTransaction[]
  
  @@index([workOrderId])
  @@index([productId])
  @@index([productionLineId])
  @@index([status])
  @@index([createdAt])
  @@map("production_orders")
}
```

### 21. Material Issue Model

```prisma
model MaterialIssue {
  id              String   @id @default(uuid())
  productionOrderId String @map("production_order_id")
  productId       String   @map("product_id")
  batchId         String?  @map("batch_id")
  bomItemId       String?  @map("bom_item_id")
  quantity        Float
  warehouseId     String   @map("warehouse_id")
  zoneId          String?  @map("zone_id")
  issuedBy        String   @map("issued_by")
  issuedAt        DateTime @default(now()) @map("issued_at")
  notes           String?
  
  productionOrder ProductionOrder @relation(fields: [productionOrderId], references: [id], onDelete: Cascade)
  product         Product          @relation(fields: [productId], references: [id])
  batch           Batch?           @relation(fields: [batchId], references: [id])
  warehouse       Warehouse        @relation(fields: [warehouseId], references: [id])
  zone            WarehouseZone?   @relation(fields: [zoneId], references: [id])
  issuer          User             @relation("MaterialIssuer", fields: [issuedBy], references: [id])
  stockTransaction StockTransaction?
  
  @@index([productionOrderId])
  @@index([productId])
  @@index([batchId])
  @@index([warehouseId])
  @@index([zoneId])
  @@map("material_issues")
}
```

---

## 🔍 Quality Control Models

### 22. Quality Inspection Model

```prisma
model QualityInspection {
  id              String        @id @default(uuid())
  productionOrderId String?    @map("production_order_id")
  workOrderId     String?      @map("work_order_id")
  batchId         String?      @map("batch_id")
  productId       String        @map("product_id")
  quantityInspected Float       @map("quantity_inspected")
  quantityPassed  Float         @map("quantity_passed")
  quantityFailed  Float         @map("quantity_failed")
  status          QualityStatus @default(PENDING)
  inspectionDate  DateTime     @map("inspection_date")
  inspector       String        @map("inspector")
  notes           String?
  defects         Json?         // Array of defect details
  createdAt       DateTime      @default(now()) @map("created_at")
  updatedAt       DateTime      @updatedAt @map("updated_at")
  
  productionOrder ProductionOrder? @relation(fields: [productionOrderId], references: [id])
  workOrder       WorkOrder?       @relation(fields: [workOrderId], references: [id])
  batch           Batch?           @relation(fields: [batchId], references: [id])
  product         Product          @relation(fields: [productId], references: [id])
  inspectorUser   User             @relation("QualityInspector", fields: [inspector], references: [id])
  
  @@index([productionOrderId])
  @@index([workOrderId])
  @@index([batchId])
  @@index([productId])
  @@index([status])
  @@index([inspectionDate])
  @@map("quality_inspections")
}
```

### 23. Waste Record Model

```prisma
model WasteRecord {
  id              String   @id @default(uuid())
  productionOrderId String? @map("production_order_id")
  productId       String   @map("product_id")
  batchId         String?  @map("batch_id")
  wasteType       WasteType @map("waste_type")
  quantity        Float
  unit            String?
  reason          String?
  warehouseId     String?  @map("warehouse_id")
  zoneId          String?  @map("zone_id")
  recordedBy      String   @map("recorded_by")
  recordedAt      DateTime @default(now()) @map("recorded_at")
  notes           String?
  
  productionOrder ProductionOrder? @relation(fields: [productionOrderId], references: [id])
  product         Product          @relation(fields: [productId], references: [id])
  batch           Batch?           @relation(fields: [batchId], references: [id])
  warehouse       Warehouse?       @relation(fields: [warehouseId], references: [id])
  zone            WarehouseZone?   @relation(fields: [zoneId], references: [id])
  recorder        User             @relation("WasteRecorder", fields: [recordedBy], references: [id])
  
  @@index([productionOrderId])
  @@index([productId])
  @@index([batchId])
  @@index([wasteType])
  @@index([recordedAt])
  @@map("waste_records")
}
```

---

## 💰 Costing & Reporting Models

### 24. Production Cost Model

```prisma
model ProductionCost {
  id              String   @id @default(uuid())
  productionOrderId String @map("production_order_id")
  materialCost    Decimal  @map("material_cost") @db.Decimal(10, 2)
  laborCost       Decimal  @map("labor_cost") @db.Decimal(10, 2)
  overheadCost    Decimal @map("overhead_cost") @db.Decimal(10, 2)
  machineCost     Decimal? @map("machine_cost") @db.Decimal(10, 2)
  totalCost       Decimal  @map("total_cost") @db.Decimal(10, 2)
  unitCost        Decimal  @map("unit_cost") @db.Decimal(10, 2)
  calculatedAt   DateTime @default(now()) @map("calculated_at")
  calculatedBy    String   @map("calculated_by")
  notes           String?
  
  productionOrder ProductionOrder @relation(fields: [productionOrderId], references: [id], onDelete: Cascade)
  calculator      User            @relation("CostCalculator", fields: [calculatedBy], references: [id])
  
  @@unique([productionOrderId])
  @@index([productionOrderId])
  @@map("production_costs")
}
```

---

## 🔄 Updated Existing Models

### Updated Product Model

```prisma
model Product {
  // ... existing fields ...
  
  // Factory Management Relations
  boms            BillOfMaterials[]
  workOrders      WorkOrder[]
  productionOrders ProductionOrder[]
  materialIssues  MaterialIssue[]
  qualityInspections QualityInspection[]
  wasteRecords    WasteRecord[]
  bomItems        BOMItem[] @relation("ComponentProduct")
  batches         Batch[]
  warehouseStockBalances WarehouseStockBalance[]
  materialRequestItems MaterialRequestItem[]
  materialTransferItems MaterialTransferItem[]
  receivingItems  ReceivingItem[]
}
```

### Updated Location Model

```prisma
model Location {
  // ... existing fields ...
  
  // Factory Management Relations
  warehouses      Warehouse[]
  plants          Plant[]
  machines        Machine[]
  materialIssues  MaterialIssue[]
  wasteRecords    WasteRecord[]
}
```

### Updated User Model

```prisma
model User {
  // ... existing fields ...
  
  // Factory Management Relations
  // Warehouse Management
  managedWarehouses Warehouse[] @relation("WarehouseManager")
  materialRequests MaterialRequest[] @relation("MaterialRequester")
  approvedMaterialRequests MaterialRequest[] @relation("MaterialApprover")
  rejectedMaterialRequests MaterialRequest[] @relation("MaterialRejecter")
  releasedMaterialRequests MaterialRequest[] @relation("MaterialReleaser")
  initiatedTransfers MaterialTransfer[] @relation("TransferInitiator")
  receivedTransfers MaterialTransfer[] @relation("TransferReceiver")
  receivingRecords ReceivingRecord[] @relation("MaterialReceiver")
  receivingQualityChecks ReceivingRecord[] @relation("ReceivingQualityChecker")
  acceptedReceivings ReceivingRecord[] @relation("MaterialAccepter")
  rejectedReceivings ReceivingRecord[] @relation("ReceivingRejecter")
  resolvedAlerts WarehouseCapacityAlert[] @relation("AlertResolver")
  
  // Plant Management
  managedPlants   Plant[] @relation("PlantManager")
  
  // Production
  createdBOMs           BillOfMaterials[] @relation("BOMCreator")
  approvedBOMs          BillOfMaterials[] @relation("BOMApprover")
  createdWorkOrders     WorkOrder[]       @relation("WorkOrderCreator")
  assignedWorkOrders    WorkOrder[]       @relation("WorkOrderAssignee")
  completedWorkOrders   WorkOrder[]       @relation("WorkOrderCompleter")
  createdProductionOrders ProductionOrder[] @relation("ProductionOrderCreator")
  startedProductionOrders ProductionOrder[] @relation("ProductionOrderStarter")
  completedProductionOrders ProductionOrder[] @relation("ProductionOrderCompleter")
  issuedMaterials       MaterialIssue[]   @relation("MaterialIssuer")
  
  // Quality & Maintenance
  performedMaintenance  MachineMaintenance[] @relation("MaintenancePerformer")
  qualityInspections    QualityInspection[] @relation("QualityInspector")
  batchQualityChecks    Batch[] @relation("BatchQualityChecker")
  recordedWaste         WasteRecord[]     @relation("WasteRecorder")
  calculatedCosts      ProductionCost[] @relation("CostCalculator")
}
```

### Updated StockTransaction Model

```prisma
model StockTransaction {
  // ... existing fields ...
  
  // Factory Management Relations
  productionOrderId String? @map("production_order_id")
  materialTransferId String? @map("material_transfer_id")
  receivingRecordId String? @map("receiving_record_id")
  materialIssueId String? @map("material_issue_id")
  productionOrder   ProductionOrder? @relation(fields: [productionOrderId], references: [id])
  materialTransfer  MaterialTransfer? @relation(fields: [materialTransferId], references: [id])
  receivingRecord   ReceivingRecord? @relation(fields: [receivingRecordId], references: [id])
  materialIssue     MaterialIssue? @relation(fields: [materialIssueId], references: [id])
}
```

**Note:** StockTransaction type enum should support factory operations:
- `RECEIPT` - Used for receiving materials from suppliers
- `ISSUE` - Used for material issues to production
- `TRANSFER` - Used for material transfers between warehouses/plants
- `ADJUSTMENT` - Used for stock adjustments
- `PRODUCTION_RECEIPT` - Used when finished goods are received from production (optional, can use RECEIPT)

### Updated PurchaseOrder Model

```prisma
model PurchaseOrder {
  // ... existing fields ...
  
  // Factory Management Relations
  receivingRecords ReceivingRecord[]
  batches         Batch[]
}
```

### Updated Supplier Model

```prisma
model Supplier {
  // ... existing fields ...
  
  // Factory Management Relations
  receivingRecords ReceivingRecord[]
  batches         Batch[]
}
```

---

## 📊 Relationships Diagram

```
Warehouse (Storage/Dispatch)
├── WarehouseZone (Zones within warehouse)
├── WarehouseStockBalance (Stock by zone and batch)
├── Batch (Batch/lot tracking)
├── MaterialRequest (Requests from plants)
├── MaterialTransfer (Transfers between warehouses/plants)
├── ReceivingRecord (Receiving from suppliers)
└── WarehouseCapacityAlert (Capacity monitoring)

Plant
├── ProductionLine
│   ├── Machine
│   │   └── MachineMaintenance
│   ├── WorkOrder
│   │   ├── ProductionOrder
│   │   │   ├── MaterialIssue
│   │   │   ├── QualityInspection
│   │   │   ├── WasteRecord
│   │   │   └── ProductionCost
│   │   └── MaterialRequest
│   └── ProductionOrder
└── MaterialRequest

Product
├── BillOfMaterials
│   └── BOMItem
├── Batch
├── WorkOrder
├── ProductionOrder
└── WarehouseStockBalance

Material Flow:
Supplier → PurchaseOrder → ReceivingRecord → Batch → WarehouseStockBalance → StockTransaction
Plant → MaterialRequest → MaterialTransfer → MaterialIssue → ProductionOrder → StockTransaction
ProductionOrder → QualityInspection → Finished Goods → StockTransaction → Dispatch Warehouse

Stock Transaction Integration:
- ReceivingRecord.accept() → Creates StockTransaction (RECEIPT) → Updates WarehouseStockBalance
- MaterialTransfer.receive() → Creates StockTransaction (TRANSFER) → Updates WarehouseStockBalance (source & destination)
- MaterialIssue.issue() → Creates StockTransaction (ISSUE) → Updates WarehouseStockBalance
- ProductionOrder.complete() → Creates StockTransaction (RECEIPT) for finished goods → Updates WarehouseStockBalance (dispatch warehouse)
```

---

## 🔑 Key Features

### 1. Warehouse Management
- ✅ Separate Storage and Dispatch warehouses
- ✅ Warehouse zones for organization
- ✅ Capacity management with alerts
- ✅ Manager assignment
- ✅ Batch/lot tracking
- ✅ Warehouse-specific stock balances (separate from Location-based balances)

### 2. Material Flow
- ✅ Material requests (Plant → Storage Warehouse)
- ✅ Approval workflow for requests
- ✅ Material transfers between warehouses/plants
- ✅ Batch tracking throughout flow
- ✅ Stock balance tracking by warehouse, zone, and batch
- ✅ Reserved quantity management for approved requests
- ✅ Stock transaction integration for all movements

### 3. Receiving Process
- ✅ Receiving records from suppliers
- ✅ Quality checks on received materials
- ✅ Batch creation on receipt
- ✅ Partial receiving support
- ✅ Automatic stock transaction creation on acceptance
- ✅ Warehouse stock balance updates

### 4. Production
- ✅ Work orders linked to plants
- ✅ Production orders with material tracking
- ✅ Batch consumption tracking (FIFO)
- ✅ Material issue with batch selection
- ✅ Quality inspections
- ✅ Waste recording
- ✅ Finished goods stock transaction creation
- ✅ Transfer of finished goods to dispatch warehouse

### 5. Tracking & Reporting
- ✅ Complete material flow visibility
- ✅ Batch traceability (full chain from supplier to customer)
- ✅ Warehouse capacity monitoring
- ✅ Production costing
- ✅ Quality metrics
- ✅ Stock transaction history for all factory operations

---

## 🔄 Business Logic & Integration Rules

### Stock Balance Management

1. **WarehouseStockBalance vs Location StockBalance**
   - `WarehouseStockBalance` tracks stock by warehouse, zone, product, and batch
   - `StockBalance` (existing) tracks stock by location and product
   - Both systems can coexist: Location-based for general inventory, Warehouse-based for factory operations
   - When materials are received into a warehouse, update `WarehouseStockBalance`
   - When materials are issued from warehouse, update `WarehouseStockBalance`

2. **Reserved Quantity Logic**
   - When MaterialRequest is approved, reserve stock in `WarehouseStockBalance.reservedQuantity`
   - Reserved quantity reduces `availableQuantity` but not `quantity`
   - When MaterialTransfer is created, move reserved quantity to transfer
   - When MaterialTransfer is received, clear reservation and update destination stock

3. **Capacity Calculation**
   - `usedCapacity` = Sum of all product volumes in warehouse (by WarehouseStockBalance)
   - `availableCapacity` = `totalCapacity` - `usedCapacity`
   - Capacity alerts triggered when:
     - WARNING: 70-85% capacity
     - CRITICAL: 85-95% capacity
     - FULL: >95% capacity
   - Capacity calculated on:
     - Receiving acceptance
     - Material transfer receipt
     - Production completion (finished goods receipt)

### Batch Management

1. **Batch Creation**
   - Created automatically when ReceivingRecord is accepted
   - Batch number format: `{PRODUCT_CODE}-{YYYYMMDD}-{SEQUENCE}`
   - One batch per product per receiving item
   - Batch linked to receiving record, purchase order, and supplier

2. **Batch Consumption (FIFO)**
   - When MaterialIssue is created, select batches using FIFO (First In First Out)
   - Selection criteria:
     1. Batch with earliest `expiryDate` (if available)
     2. Batch with earliest `receivedDate` (if no expiry)
     3. Batch with earliest `manufacturingDate` (if available)
   - Consume from batches until required quantity is met
   - Update `Batch.consumedQuantity` and `Batch.availableQuantity`
   - Update `WarehouseStockBalance` for each batch consumed

3. **Batch Status Management**
   - `ACTIVE` - Available for use
   - `QUARANTINE` - Under quality check
   - `REJECTED` - Failed quality check
   - `EXPIRED` - Past expiry date
   - `CONSUMED` - Fully consumed

### Material Flow Integration

1. **Receiving → Stock Balance**
   ```
   ReceivingRecord.accept() →
     Create Batch records →
     Create StockTransaction (RECEIPT) →
     Update WarehouseStockBalance (quantity += acceptedQuantity) →
     Update Warehouse.usedCapacity →
     Check capacity alerts
   ```

2. **Material Request → Transfer**
   ```
   MaterialRequest.approve() →
     Reserve stock in WarehouseStockBalance (reservedQuantity += approvedQuantity) →
     Create MaterialTransfer →
     Update MaterialRequest.status = APPROVED
   
   MaterialTransfer.receive() →
     Create StockTransaction (TRANSFER) →
     Update WarehouseStockBalance (source: quantity -= transferred, reservedQuantity -= transferred) →
     Update WarehouseStockBalance (destination: quantity += received) →
     Update Warehouse.usedCapacity (both warehouses) →
     Update MaterialRequest.releasedQuantity
   ```

3. **Material Issue → Production**
   ```
   MaterialIssue.issue() →
     Select batches (FIFO) →
     Create StockTransaction (ISSUE) →
     Update WarehouseStockBalance (quantity -= issued, reservedQuantity -= issued) →
     Update Batch (consumedQuantity += issued, availableQuantity -= issued) →
     Update Warehouse.usedCapacity
   ```

4. **Production Completion → Finished Goods**
   ```
   ProductionOrder.complete() →
     Create StockTransaction (RECEIPT) for finished goods →
     Update WarehouseStockBalance (dispatch warehouse: quantity += goodQuantity) →
     Update Warehouse.usedCapacity (dispatch warehouse) →
     Check capacity alerts
   ```

### Validation Rules

1. **Material Request Validation**
   - Check stock availability: `availableQuantity >= requestedQuantity` for each item
   - Check warehouse capacity: Destination has space for requested materials
   - Check batch availability: Sufficient batches with valid status
   - Validate warehouse type: Source must be STORAGE warehouse

2. **Material Transfer Validation**
   - Validate source warehouse has sufficient stock
   - Validate destination warehouse has capacity
   - Validate batches are available and not expired
   - Validate transfer status transitions (PENDING → IN_TRANSIT → RECEIVED)

3. **Material Issue Validation**
   - Validate production order is IN_PROGRESS
   - Validate sufficient stock in warehouse
   - Validate batch availability (FIFO selection)
   - Validate batch not expired or quarantined

4. **Production Order Validation**
   - Validate work order is IN_PROGRESS or PLANNED
   - Validate material requirements are met (check BOM)
   - Validate production line capacity
   - Validate machine availability

### Capacity Alert Triggers

1. **Automatic Checks**
   - On receiving acceptance
   - On material transfer receipt
   - On production completion (finished goods)
   - Scheduled background job (every hour)

2. **Alert Resolution**
   - Alert marked as resolved when capacity drops below threshold
   - Manual resolution by warehouse manager
   - Resolution tracked with `resolvedBy` and `resolvedAt`

---

**Document Version:** 2.0  
**Last Updated:** 2025-01-XX  
**Conversion Approach:** Complete transformation of retailer system to factory management system  
**Related Documents:** 
- FACTORY_MANAGEMENT_IMPLEMENTATION.md
- FACTORY_MANAGEMENT_PHASES.md

---

## 📝 Conversion Notes

### Database Migration Strategy

1. **Additive Changes First**: New factory models are added without breaking existing retailer models
2. **Gradual Transformation**: Existing models are extended with new relations and fields
3. **Backward Compatibility**: Existing retailer functionality remains intact during conversion
4. **Data Migration**: When ready, retailer data can be migrated to factory models

### Model Status

- ✅ = Implemented in database schema
- 📋 = Planned for future phases
- ⏳ = In progress

**Phase 1 (Complete):**
- ✅ Warehouse, WarehouseZone, WarehouseStockBalance, WarehouseCapacityAlert
- ✅ Batch (minimal)
- ✅ Location, User (extended)

**Phase 2 (Planned):**
- 📋 Plant, MaterialRequest, MaterialTransfer

**Phase 3 (Planned):**
- 📋 ReceivingRecord, ReceivingItem (transform from PurchaseOrder)
- 📋 Batch (full implementation)

**Phase 4-7 (Planned):**
- 📋 Production models (BOM, WorkOrder, ProductionOrder, etc.)
- 📋 Quality and waste models
- 📋 Costing models

