# 🏭 Factory Management System - Complete Implementation Structure

## 📋 Table of Contents
1. [Overview](#overview)
2. [Backend Architecture](#backend-architecture)
3. [Backend Modules](#backend-modules)
4. [Frontend Architecture](#frontend-architecture)
5. [Frontend Pages & Components](#frontend-pages--components)
6. [API Endpoints](#api-endpoints)
7. [Services & Business Logic](#services--business-logic)
8. [Integration Points](#integration-points)
9. [Permissions Structure](#permissions-structure)

---

## 🎯 Overview

This document contains the complete implementation structure for converting the existing **Retailer Inventory Management System** into a **Factory Management System**.

### Conversion Strategy

This is a **complete transformation** approach where existing retailer features are being converted to factory management features:

**Backend Transformations:**
- `pos/` → `production-orders/` (Sales → Production Orders)
- `purchases/` → `receiving/` (Purchases → Material Receiving)
- `stock-balances/` → `warehouse-stock/` (Stock → Warehouse Stock)
- `locations/` → Extended with `warehouses/` and `plants/` (Locations → Warehouses/Plants)
- `customers/` → `suppliers/` or remove (Customers → Suppliers)

**Frontend Transformations:**
- `/dashboard/pos` → `/dashboard/production-orders`
- `/dashboard/purchases` → `/dashboard/receiving`
- `/dashboard/stock` → `/dashboard/warehouse-stock`
- `/dashboard/locations` → `/dashboard/warehouses` and `/dashboard/plants`
- `/dashboard/customers` → `/dashboard/suppliers` or remove

**Current Implementation Status:**
- ✅ **Warehouses Module**: Complete (backend + frontend)
- ✅ **Zones Module**: Complete (backend + frontend)
- ✅ **Navigation**: Converted to factory management
- ✅ **Dashboard**: Converted to factory dashboard
- ⏳ **Remaining Modules**: To be implemented/transformed in subsequent phases

This document includes:
- Backend module structure (NestJS) - existing and new modules
- Frontend page structure (Next.js) - converted pages
- Service implementations - transformed services
- Controller endpoints - updated APIs
- Component architecture - factory-specific components
- API specifications - factory management APIs

---

## 🔧 Backend Architecture

### Module Organization

**Current Implementation Status:**
- ✅ = Complete
- ⏳ = In Progress
- 📋 = Planned

```
backend/src/
├── warehouses/ ✅ COMPLETE
│   ├── warehouses.module.ts
│   ├── warehouses.controller.ts
│   ├── warehouses.service.ts
│   ├── zones/
│   │   ├── zones.controller.ts
│   │   ├── zones-direct.controller.ts ✅
│   │   └── zones.service.ts
│   └── dto/
│       ├── create-warehouse.dto.ts
│       ├── update-warehouse.dto.ts
│       ├── warehouse-filters.dto.ts
│       ├── update-capacity.dto.ts
│       └── assign-manager.dto.ts
├── plants/ 📋 PLANNED (Phase 2)
│   ├── plants.module.ts
│   ├── plants.controller.ts
│   ├── plants.service.ts
│   └── dto/
│       ├── create-plant.dto.ts
│       ├── update-plant.dto.ts
│       └── plant-filters.dto.ts
├── batches/ 📋 PLANNED (Phase 3)
│   ├── batches.module.ts
│   ├── batches.controller.ts
│   ├── batches.service.ts
│   └── dto/
│       ├── create-batch.dto.ts
│       ├── update-batch.dto.ts
│       └── batch-filters.dto.ts
├── material-requests/ 📋 PLANNED (Phase 2)
│   ├── material-requests.module.ts
│   ├── material-requests.controller.ts
│   ├── material-requests.service.ts
│   └── dto/
│       ├── create-material-request.dto.ts
│       ├── update-material-request.dto.ts
│       ├── approve-material-request.dto.ts
│       └── material-request-filters.dto.ts
├── material-transfers/ 📋 PLANNED (Phase 2)
│   ├── material-transfers.module.ts
│   ├── material-transfers.controller.ts
│   ├── material-transfers.service.ts
│   └── dto/
│       ├── create-material-transfer.dto.ts
│       ├── receive-material-transfer.dto.ts
│       └── transfer-filters.dto.ts
├── receiving/ 📋 PLANNED (Phase 3)
│   ├── receiving.module.ts (Transform from purchases/)
│   ├── receiving.controller.ts
│   ├── receiving.service.ts
│   └── dto/
│       ├── create-receiving.dto.ts
│       ├── quality-check.dto.ts
│       └── receiving-filters.dto.ts
├── production-lines/ 📋 PLANNED (Phase 4)
│   ├── production-lines.module.ts
│   ├── production-lines.controller.ts
│   ├── production-lines.service.ts
│   └── dto/
│       ├── create-production-line.dto.ts
│       └── update-production-line.dto.ts
├── machines/ 📋 PLANNED (Phase 4)
│   ├── machines.module.ts
│   ├── machines.controller.ts
│   ├── machines.service.ts
│   ├── maintenance/
│   │   ├── maintenance.controller.ts
│   │   └── maintenance.service.ts
│   └── dto/
│       ├── create-machine.dto.ts
│       └── schedule-maintenance.dto.ts
├── shifts/ 📋 PLANNED (Phase 4)
│   ├── shifts.module.ts
│   ├── shifts.controller.ts
│   ├── shifts.service.ts
│   └── dto/
│       ├── create-shift.dto.ts
│       └── update-shift.dto.ts
├── bom/ 📋 PLANNED (Phase 4)
│   ├── bom.module.ts
│   ├── bom.controller.ts
│   ├── bom.service.ts
│   └── dto/
│       ├── create-bom.dto.ts
│       ├── create-bom-item.dto.ts
│       └── bom-filters.dto.ts
├── work-orders/ 📋 PLANNED (Phase 4)
│   ├── work-orders.module.ts
│   ├── work-orders.controller.ts
│   ├── work-orders.service.ts
│   └── dto/
│       ├── create-work-order.dto.ts
│       ├── schedule-work-order.dto.ts
│       └── work-order-filters.dto.ts
├── production-orders/ 📋 PLANNED (Phase 5)
│   ├── production-orders.module.ts (Transform from pos/)
│   ├── production-orders.controller.ts
│   ├── production-orders.service.ts
│   ├── material-issue.service.ts
│   └── dto/
│       ├── create-production-order.dto.ts
│       ├── start-production.dto.ts
│       ├── complete-production.dto.ts
│       └── issue-material.dto.ts
├── quality-control/ 📋 PLANNED (Phase 6)
│   ├── quality-control.module.ts
│   ├── quality-control.controller.ts
│   ├── quality-control.service.ts
│   └── dto/
│       ├── create-inspection.dto.ts
│       └── quality-filters.dto.ts
├── waste/ 📋 PLANNED (Phase 6)
│   ├── waste.module.ts
│   ├── waste.controller.ts
│   ├── waste.service.ts
│   └── dto/
│       ├── create-waste-record.dto.ts
│       └── waste-filters.dto.ts
├── production-costing/ 📋 PLANNED (Phase 7)
│   ├── production-costing.module.ts
│   ├── production-costing.controller.ts
│   ├── production-costing.service.ts
│   └── dto/
│       ├── calculate-cost.dto.ts
│       └── cost-analysis.dto.ts
└── production-reports/ 📋 PLANNED (Phase 7)
    ├── production-reports.module.ts
    ├── production-reports.controller.ts
    └── production-reports.service.ts

**Existing Modules (To be transformed or kept):**
├── locations/ ✅ (Extended with warehouse/plant relations)
├── stock-balances/ 📋 (To be extended for warehouse stock)
├── stock-transactions/ ✅ (Keep for factory operations)
├── purchases/ 📋 (Transform to receiving/ in Phase 3)
├── pos/ 📋 (Transform to production-orders/ in Phase 5)
├── customers/ 📋 (Transform to suppliers/ or remove)
├── suppliers/ ✅ (Keep as-is)
├── products/ ✅ (Keep as-is)
└── users/ ✅ (Keep as-is)
```

---

## 📦 Backend Modules

### Module 1: Warehouses Module

#### Service: WarehousesService

```typescript
@Injectable()
export class WarehousesService {
  // CRUD Operations
  async create(tenantClient: PrismaClient, dto: CreateWarehouseDto, userId: string): Promise<Warehouse>
  async findAll(tenantClient: PrismaClient, filters: WarehouseFiltersDto): Promise<PaginatedResponse<Warehouse>>
  async findOne(tenantClient: PrismaClient, id: string): Promise<Warehouse>
  async update(tenantClient: PrismaClient, id: string, dto: UpdateWarehouseDto, userId: string): Promise<Warehouse>
  async remove(tenantClient: PrismaClient, id: string): Promise<void>
  
  // Capacity Management
  async updateCapacity(tenantClient: PrismaClient, id: string, usedCapacity: number): Promise<Warehouse>
  async getCapacityInfo(tenantClient: PrismaClient, id: string): Promise<CapacityInfo>
  async checkCapacityAlerts(tenantClient: PrismaClient, id: string): Promise<CapacityAlert[]>
  async calculateAvailableCapacity(tenantClient: PrismaClient, id: string): Promise<number>
  
  // Manager Assignment
  async assignManager(tenantClient: PrismaClient, id: string, managerId: string): Promise<Warehouse>
  async removeManager(tenantClient: PrismaClient, id: string): Promise<Warehouse>
  
  // Status Management
  async updateStatus(tenantClient: PrismaClient, id: string, status: WarehouseStatus): Promise<Warehouse>
  
  // Statistics
  async getWarehouseStats(tenantClient: PrismaClient, id: string): Promise<WarehouseStats>
  async getStockSummary(tenantClient: PrismaClient, id: string): Promise<StockSummary>
}
```

#### Controller: WarehousesController

```typescript
@Controller('warehouses')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class WarehousesController {
  @Post()
  @RequirePermission('warehouses.create')
  create(@Body() dto: CreateWarehouseDto, @CurrentUser() user: User, @Request() req: TenantRequest)
  
  @Get()
  @RequirePermission('warehouses.view')
  findAll(@Query() filters: WarehouseFiltersDto, @Request() req: TenantRequest)
  
  @Get(':id')
  @RequirePermission('warehouses.view')
  findOne(@Param('id') id: string, @Request() req: TenantRequest)
  
  @Put(':id')
  @RequirePermission('warehouses.update')
  update(@Param('id') id: string, @Body() dto: UpdateWarehouseDto, @Request() req: TenantRequest)
  
  @Delete(':id')
  @RequirePermission('warehouses.delete')
  remove(@Param('id') id: string, @Request() req: TenantRequest)
  
  @Patch(':id/capacity')
  @RequirePermission('warehouses.update')
  updateCapacity(@Param('id') id: string, @Body() dto: UpdateCapacityDto, @Request() req: TenantRequest)
  
  @Get(':id/capacity')
  @RequirePermission('warehouses.view')
  getCapacityInfo(@Param('id') id: string, @Request() req: TenantRequest)
  
  @Get(':id/alerts')
  @RequirePermission('warehouses.view')
  getCapacityAlerts(@Param('id') id: string, @Request() req: TenantRequest)
  
  @Patch(':id/manager')
  @RequirePermission('warehouses.update')
  assignManager(@Param('id') id: string, @Body() dto: AssignManagerDto, @Request() req: TenantRequest)
  
  @Get(':id/stats')
  @RequirePermission('warehouses.view')
  getStats(@Param('id') id: string, @Request() req: TenantRequest)
}
```

---

### Module 2: Warehouse Zones Module

#### Service: ZonesService

```typescript
@Injectable()
export class ZonesService {
  async create(tenantClient: PrismaClient, warehouseId: string, dto: CreateZoneDto, userId: string): Promise<WarehouseZone>
  async findAll(tenantClient: PrismaClient, warehouseId: string): Promise<WarehouseZone[]>
  async findOne(tenantClient: PrismaClient, id: string): Promise<WarehouseZone>
  async update(tenantClient: PrismaClient, id: string, dto: UpdateZoneDto): Promise<WarehouseZone>
  async remove(tenantClient: PrismaClient, id: string): Promise<void>
  async getZoneCapacity(tenantClient: PrismaClient, id: string): Promise<ZoneCapacity>
  async updateZoneCapacity(tenantClient: PrismaClient, id: string, usedCapacity: number): Promise<WarehouseZone>
}
```

---

### Module 3: Plants Module

#### Service: PlantsService

```typescript
@Injectable()
export class PlantsService {
  async create(tenantClient: PrismaClient, dto: CreatePlantDto, userId: string): Promise<Plant>
  async findAll(tenantClient: PrismaClient, filters: PlantFiltersDto): Promise<PaginatedResponse<Plant>>
  async findOne(tenantClient: PrismaClient, id: string): Promise<Plant>
  async update(tenantClient: PrismaClient, id: string, dto: UpdatePlantDto): Promise<Plant>
  async remove(tenantClient: PrismaClient, id: string): Promise<void>
  async assignManager(tenantClient: PrismaClient, id: string, managerId: string): Promise<Plant>
  async getPlantStats(tenantClient: PrismaClient, id: string): Promise<PlantStats>
}
```

---

### Module 4: Batches Module

#### Service: BatchesService

```typescript
@Injectable()
export class BatchesService {
  async create(tenantClient: PrismaClient, dto: CreateBatchDto, userId: string): Promise<Batch>
  async findAll(tenantClient: PrismaClient, filters: BatchFiltersDto): Promise<PaginatedResponse<Batch>>
  async findOne(tenantClient: PrismaClient, id: string): Promise<Batch>
  async update(tenantClient: PrismaClient, id: string, dto: UpdateBatchDto): Promise<Batch>
  async consumeBatch(tenantClient: PrismaClient, id: string, quantity: number): Promise<Batch>
  async getBatchAvailability(tenantClient: PrismaClient, id: string): Promise<number>
  async getExpiringBatches(tenantClient: PrismaClient, days: number): Promise<Batch[]>
  async updateBatchStatus(tenantClient: PrismaClient, id: string, status: BatchStatus): Promise<Batch>
  async qualityCheckBatch(tenantClient: PrismaClient, id: string, dto: QualityCheckBatchDto, userId: string): Promise<Batch>
}
```

---

### Module 5: Material Requests Module

#### Service: MaterialRequestsService

```typescript
@Injectable()
export class MaterialRequestsService {
  // CRUD Operations
  async create(tenantClient: PrismaClient, dto: CreateMaterialRequestDto, userId: string): Promise<MaterialRequest>
  async findAll(tenantClient: PrismaClient, filters: MaterialRequestFiltersDto): Promise<PaginatedResponse<MaterialRequest>>
  async findOne(tenantClient: PrismaClient, id: string): Promise<MaterialRequest>
  async update(tenantClient: PrismaClient, id: string, dto: UpdateMaterialRequestDto): Promise<MaterialRequest>
  async cancel(tenantClient: PrismaClient, id: string, userId: string, reason: string): Promise<MaterialRequest>
  
  // Approval Workflow
  async submitForApproval(tenantClient: PrismaClient, id: string, userId: string): Promise<MaterialRequest>
  async approve(tenantClient: PrismaClient, id: string, approverId: string, dto?: ApproveMaterialRequestDto): Promise<MaterialRequest>
  async reject(tenantClient: PrismaClient, id: string, rejecterId: string, reason: string): Promise<MaterialRequest>
  
  // Release Process
  async release(tenantClient: PrismaClient, id: string, releaserId: string): Promise<MaterialTransfer>
  async partialRelease(tenantClient: PrismaClient, id: string, dto: PartialReleaseDto, releaserId: string): Promise<MaterialTransfer>
  
  // Validation
  async validateStockAvailability(tenantClient: PrismaClient, requestId: string): Promise<StockValidationResult>
  async checkCapacity(tenantClient: PrismaClient, requestId: string): Promise<CapacityCheckResult>
  
  // Items Management
  async addItem(tenantClient: PrismaClient, requestId: string, dto: CreateMaterialRequestItemDto): Promise<MaterialRequestItem>
  async updateItem(tenantClient: PrismaClient, requestId: string, itemId: string, dto: UpdateMaterialRequestItemDto): Promise<MaterialRequestItem>
  async removeItem(tenantClient: PrismaClient, requestId: string, itemId: string): Promise<void>
}
```

#### Controller: MaterialRequestsController

```typescript
@Controller('material-requests')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class MaterialRequestsController {
  @Post()
  @RequirePermission('material_requests.create')
  create(@Body() dto: CreateMaterialRequestDto, @CurrentUser() user: User, @Request() req: TenantRequest)
  
  @Get()
  @RequirePermission('material_requests.view')
  findAll(@Query() filters: MaterialRequestFiltersDto, @Request() req: TenantRequest)
  
  @Get(':id')
  @RequirePermission('material_requests.view')
  findOne(@Param('id') id: string, @Request() req: TenantRequest)
  
  @Put(':id')
  @RequirePermission('material_requests.update')
  update(@Param('id') id: string, @Body() dto: UpdateMaterialRequestDto, @Request() req: TenantRequest)
  
  @Post(':id/submit')
  @RequirePermission('material_requests.update')
  submitForApproval(@Param('id') id: string, @CurrentUser() user: User, @Request() req: TenantRequest)
  
  @Post(':id/approve')
  @RequirePermission('material_requests.approve')
  approve(@Param('id') id: string, @Body() dto: ApproveMaterialRequestDto, @CurrentUser() user: User, @Request() req: TenantRequest)
  
  @Post(':id/reject')
  @RequirePermission('material_requests.approve')
  reject(@Param('id') id: string, @Body() dto: RejectMaterialRequestDto, @CurrentUser() user: User, @Request() req: TenantRequest)
  
  @Post(':id/release')
  @RequirePermission('material_requests.release')
  release(@Param('id') id: string, @CurrentUser() user: User, @Request() req: TenantRequest)
  
  @Post(':id/items')
  @RequirePermission('material_requests.update')
  addItem(@Param('id') id: string, @Body() dto: CreateMaterialRequestItemDto, @Request() req: TenantRequest)
  
  @Get(':id/validate-stock')
  @RequirePermission('material_requests.view')
  validateStock(@Param('id') id: string, @Request() req: TenantRequest)
}
```

---

### Module 6: Material Transfers Module

#### Service: MaterialTransfersService

```typescript
@Injectable()
export class MaterialTransfersService {
  async create(tenantClient: PrismaClient, dto: CreateMaterialTransferDto, userId: string): Promise<MaterialTransfer>
  async findAll(tenantClient: PrismaClient, filters: MaterialTransferFiltersDto): Promise<PaginatedResponse<MaterialTransfer>>
  async findOne(tenantClient: PrismaClient, id: string): Promise<MaterialTransfer>
  async receive(tenantClient: PrismaClient, id: string, dto: ReceiveMaterialTransferDto, userId: string): Promise<MaterialTransfer>
  async partialReceive(tenantClient: PrismaClient, id: string, dto: PartialReceiveDto, userId: string): Promise<MaterialTransfer>
  async cancel(tenantClient: PrismaClient, id: string, userId: string, reason: string): Promise<MaterialTransfer>
  async updateStatus(tenantClient: PrismaClient, id: string, status: MaterialTransferStatus): Promise<MaterialTransfer>
  async createStockTransactions(tenantClient: PrismaClient, transferId: string, userId: string): Promise<void>
  async updateStockBalances(tenantClient: PrismaClient, transferId: string): Promise<void>
  async releaseReservedStock(tenantClient: PrismaClient, transferId: string): Promise<void>
}
```

**Integration Notes:**
- `receive()` method should:
  1. Create StockTransaction records (type: TRANSFER) for each item
  2. Update WarehouseStockBalance (source: decrease, destination: increase)
  3. Release reserved quantities from source warehouse
  4. Update Warehouse.usedCapacity for both warehouses
  5. Check and create capacity alerts if needed
  6. Update MaterialRequest.releasedQuantity

---

### Module 7: Receiving Module

#### Service: ReceivingService

```typescript
@Injectable()
export class ReceivingService {
  async create(tenantClient: PrismaClient, dto: CreateReceivingDto, userId: string): Promise<ReceivingRecord>
  async findAll(tenantClient: PrismaClient, filters: ReceivingFiltersDto): Promise<PaginatedResponse<ReceivingRecord>>
  async findOne(tenantClient: PrismaClient, id: string): Promise<ReceivingRecord>
  async addItem(tenantClient: PrismaClient, receivingId: string, dto: CreateReceivingItemDto): Promise<ReceivingItem>
  async updateItem(tenantClient: PrismaClient, receivingId: string, itemId: string, dto: UpdateReceivingItemDto): Promise<ReceivingItem>
  async qualityCheck(tenantClient: PrismaClient, id: string, dto: QualityCheckDto, userId: string): Promise<ReceivingRecord>
  async accept(tenantClient: PrismaClient, id: string, userId: string): Promise<ReceivingRecord>
  async reject(tenantClient: PrismaClient, id: string, userId: string, reason: string): Promise<ReceivingRecord>
  async createBatches(tenantClient: PrismaClient, receivingId: string): Promise<Batch[]>
  async updateStockBalances(tenantClient: PrismaClient, receivingId: string): Promise<void>
  async createStockTransactions(tenantClient: PrismaClient, receivingId: string, userId: string): Promise<void>
  async updateWarehouseCapacity(tenantClient: PrismaClient, warehouseId: string): Promise<void>
}
```

**Integration Notes:**
- `accept()` method should:
  1. Create batches for accepted items
  2. Create StockTransaction records (type: RECEIPT)
  3. Update WarehouseStockBalance for each item
  4. Update Warehouse.usedCapacity
  5. Check and create capacity alerts if needed

---

### Module 8: Production Lines Module

#### Service: ProductionLinesService

```typescript
@Injectable()
export class ProductionLinesService {
  async create(tenantClient: PrismaClient, dto: CreateProductionLineDto, userId: string): Promise<ProductionLine>
  async findAll(tenantClient: PrismaClient, plantId: string): Promise<ProductionLine[]>
  async findOne(tenantClient: PrismaClient, id: string): Promise<ProductionLine>
  async update(tenantClient: PrismaClient, id: string, dto: UpdateProductionLineDto): Promise<ProductionLine>
  async remove(tenantClient: PrismaClient, id: string): Promise<void>
  async updateEfficiency(tenantClient: PrismaClient, id: string, efficiency: number): Promise<ProductionLine>
  async getCapacity(tenantClient: PrismaClient, id: string, date: Date): Promise<LineCapacity>
}
```

---

### Module 9: Machines Module

#### Service: MachinesService

```typescript
@Injectable()
export class MachinesService {
  async create(tenantClient: PrismaClient, dto: CreateMachineDto, userId: string): Promise<Machine>
  async findAll(tenantClient: PrismaClient, filters: MachineFiltersDto): Promise<PaginatedResponse<Machine>>
  async findOne(tenantClient: PrismaClient, id: string): Promise<Machine>
  async update(tenantClient: PrismaClient, id: string, dto: UpdateMachineDto): Promise<Machine>
  async remove(tenantClient: PrismaClient, id: string): Promise<void>
  async updateStatus(tenantClient: PrismaClient, id: string, status: MachineStatus): Promise<Machine>
  async scheduleMaintenance(tenantClient: PrismaClient, id: string, dto: ScheduleMaintenanceDto): Promise<MachineMaintenance>
  async getMaintenanceHistory(tenantClient: PrismaClient, machineId: string): Promise<MachineMaintenance[]>
}
```

---

### Module 10: BOM Module

#### Service: BOMService

```typescript
@Injectable()
export class BOMService {
  async create(tenantClient: PrismaClient, dto: CreateBOMDto, userId: string): Promise<BillOfMaterials>
  async findAll(tenantClient: PrismaClient, filters: BOMFiltersDto): Promise<PaginatedResponse<BillOfMaterials>>
  async findOne(tenantClient: PrismaClient, id: string): Promise<BillOfMaterials>
  async update(tenantClient: PrismaClient, id: string, dto: UpdateBOMDto): Promise<BillOfMaterials>
  async approve(tenantClient: PrismaClient, id: string, approverId: string): Promise<BillOfMaterials>
  async calculateCost(tenantClient: PrismaClient, id: string): Promise<BOMCost>
  async addItem(tenantClient: PrismaClient, bomId: string, dto: CreateBOMItemDto): Promise<BOMItem>
  async removeItem(tenantClient: PrismaClient, bomId: string, itemId: string): Promise<void>
  async getActiveBOM(tenantClient: PrismaClient, productId: string): Promise<BillOfMaterials>
  async createVersion(tenantClient: PrismaClient, bomId: string, newVersion: string): Promise<BillOfMaterials>
}
```

---

### Module 11: Work Orders Module

#### Service: WorkOrdersService

```typescript
@Injectable()
export class WorkOrdersService {
  async create(tenantClient: PrismaClient, dto: CreateWorkOrderDto, userId: string): Promise<WorkOrder>
  async findAll(tenantClient: PrismaClient, filters: WorkOrderFiltersDto): Promise<PaginatedResponse<WorkOrder>>
  async findOne(tenantClient: PrismaClient, id: string): Promise<WorkOrder>
  async update(tenantClient: PrismaClient, id: string, dto: UpdateWorkOrderDto): Promise<WorkOrder>
  async start(tenantClient: PrismaClient, id: string, userId: string): Promise<WorkOrder>
  async complete(tenantClient: PrismaClient, id: string, userId: string, dto: CompleteWorkOrderDto): Promise<WorkOrder>
  async cancel(tenantClient: PrismaClient, id: string, userId: string, reason: string): Promise<WorkOrder>
  async assign(tenantClient: PrismaClient, id: string, userId: string, assigneeId: string): Promise<WorkOrder>
  async schedule(tenantClient: PrismaClient, id: string, dto: ScheduleWorkOrderDto): Promise<WorkOrder>
  async getSchedule(tenantClient: PrismaClient, startDate: Date, endDate: Date, plantId?: string): Promise<WorkOrder[]>
  async createMaterialRequest(tenantClient: PrismaClient, workOrderId: string, userId: string): Promise<MaterialRequest>
}
```

---

### Module 12: Production Orders Module

#### Service: ProductionOrdersService

```typescript
@Injectable()
export class ProductionOrdersService {
  async create(tenantClient: PrismaClient, dto: CreateProductionOrderDto, userId: string): Promise<ProductionOrder>
  async findAll(tenantClient: PrismaClient, filters: ProductionOrderFiltersDto): Promise<PaginatedResponse<ProductionOrder>>
  async findOne(tenantClient: PrismaClient, id: string): Promise<ProductionOrder>
  async start(tenantClient: PrismaClient, id: string, userId: string): Promise<ProductionOrder>
  async updateProgress(tenantClient: PrismaClient, id: string, dto: UpdateProductionProgressDto): Promise<ProductionOrder>
  async complete(tenantClient: PrismaClient, id: string, userId: string, dto: CompleteProductionDto): Promise<ProductionOrder>
  async cancel(tenantClient: PrismaClient, id: string, userId: string, reason: string): Promise<ProductionOrder>
  async getMaterialRequirements(tenantClient: PrismaClient, id: string): Promise<MaterialRequirement[]>
  async createFinishedGoodsStockTransaction(tenantClient: PrismaClient, productionOrderId: string, userId: string): Promise<StockTransaction>
  async transferFinishedGoodsToDispatch(tenantClient: PrismaClient, productionOrderId: string, dispatchWarehouseId: string, userId: string): Promise<void>
}
```

**Integration Notes:**
- `complete()` method should:
  1. Validate quality inspection passed (if required)
  2. Create StockTransaction (type: RECEIPT) for finished goods
  3. Update WarehouseStockBalance in dispatch warehouse
  4. Update Warehouse.usedCapacity (dispatch warehouse)
  5. Check and create capacity alerts if needed
  6. Create batch records for finished goods (if batch tracking enabled)

#### Service: MaterialIssueService

```typescript
@Injectable()
export class MaterialIssueService {
  async issueMaterial(tenantClient: PrismaClient, dto: IssueMaterialDto, userId: string): Promise<MaterialIssue>
  async issueBulkMaterials(tenantClient: PrismaClient, productionOrderId: string, userId: string): Promise<MaterialIssue[]>
  async getIssuedMaterials(tenantClient: PrismaClient, productionOrderId: string): Promise<MaterialIssue[]>
  async updateStockBalances(tenantClient: PrismaClient, materialIssueId: string): Promise<void>
  async createStockTransaction(tenantClient: PrismaClient, materialIssueId: string, userId: string): Promise<StockTransaction>
  async selectBatchesFIFO(tenantClient: PrismaClient, productId: string, warehouseId: string, quantity: number): Promise<BatchSelection[]>
  async consumeBatches(tenantClient: PrismaClient, batchSelections: BatchSelection[], quantity: number): Promise<void>
}

interface BatchSelection {
  batchId: string
  quantity: number
  batch: Batch
}
```

**Integration Notes:**
- `issueMaterial()` method should:
  1. Select batches using FIFO algorithm
  2. Validate batch availability and status
  3. Create MaterialIssue record
  4. Create StockTransaction (type: ISSUE)
  5. Update WarehouseStockBalance (decrease quantity)
  6. Update Batch (increase consumedQuantity, decrease availableQuantity)
  7. Update Warehouse.usedCapacity

---

### Module 13: Quality Control Module

#### Service: QualityControlService

```typescript
@Injectable()
export class QualityControlService {
  async createInspection(tenantClient: PrismaClient, dto: CreateInspectionDto, inspectorId: string): Promise<QualityInspection>
  async findAll(tenantClient: PrismaClient, filters: QualityFiltersDto): Promise<PaginatedResponse<QualityInspection>>
  async findOne(tenantClient: PrismaClient, id: string): Promise<QualityInspection>
  async updateInspection(tenantClient: PrismaClient, id: string, dto: UpdateInspectionDto): Promise<QualityInspection>
  async approve(tenantClient: PrismaClient, id: string, inspectorId: string): Promise<QualityInspection>
  async reject(tenantClient: PrismaClient, id: string, inspectorId: string, reason: string): Promise<QualityInspection>
  async getQualityMetrics(tenantClient: PrismaClient, filters: QualityFiltersDto): Promise<QualityMetrics>
}
```

---

### Module 14: Waste Module

#### Service: WasteService

```typescript
@Injectable()
export class WasteService {
  async create(tenantClient: PrismaClient, dto: CreateWasteRecordDto, userId: string): Promise<WasteRecord>
  async findAll(tenantClient: PrismaClient, filters: WasteFiltersDto): Promise<PaginatedResponse<WasteRecord>>
  async findOne(tenantClient: PrismaClient, id: string): Promise<WasteRecord>
  async update(tenantClient: PrismaClient, id: string, dto: UpdateWasteRecordDto): Promise<WasteRecord>
  async getWasteAnalysis(tenantClient: PrismaClient, filters: WasteFiltersDto): Promise<WasteAnalysis>
}
```

---

### Module 15: Production Costing Module

#### Service: ProductionCostingService

```typescript
@Injectable()
export class ProductionCostingService {
  async calculateCost(tenantClient: PrismaClient, productionOrderId: string, userId: string): Promise<ProductionCost>
  async getCostAnalysis(tenantClient: PrismaClient, filters: CostAnalysisDto): Promise<CostAnalysis>
  async getProductCost(tenantClient: PrismaClient, productId: string): Promise<ProductCost>
  async getProfitabilityReport(tenantClient: PrismaClient, filters: CostAnalysisDto): Promise<ProfitabilityReport>
  async calculateMaterialCost(tenantClient: PrismaClient, productionOrderId: string): Promise<number>
  async calculateLaborCost(tenantClient: PrismaClient, productionOrderId: string): Promise<number>
  async calculateOverheadCost(tenantClient: PrismaClient, productionOrderId: string): Promise<number>
}
```

---

### Module 16: Production Reports Module

#### Service: ProductionReportsService

```typescript
@Injectable()
export class ProductionReportsService {
  async getProductionSummary(tenantClient: PrismaClient, filters: ReportFiltersDto): Promise<ProductionSummary>
  async getEfficiencyReport(tenantClient: PrismaClient, filters: ReportFiltersDto): Promise<EfficiencyReport>
  async getQualityReport(tenantClient: PrismaClient, filters: ReportFiltersDto): Promise<QualityReport>
  async getWasteReport(tenantClient: PrismaClient, filters: ReportFiltersDto): Promise<WasteReport>
  async getMachineUtilization(tenantClient: PrismaClient, filters: ReportFiltersDto): Promise<MachineUtilizationReport>
  async getProductionCostReport(tenantClient: PrismaClient, filters: ReportFiltersDto): Promise<CostReport>
  async getMaterialFlowReport(tenantClient: PrismaClient, filters: ReportFiltersDto): Promise<MaterialFlowReport>
  async getWarehouseReport(tenantClient: PrismaClient, filters: ReportFiltersDto): Promise<WarehouseReport>
}
```

---

## 🎨 Frontend Architecture

### Page Structure

```
frontend/app/dashboard/factory/
├── page.tsx                          # Factory Dashboard
├── warehouses/
│   ├── page.tsx                      # Warehouse List
│   ├── [id]/
│   │   ├── page.tsx                  # Warehouse Details
│   │   ├── zones/
│   │   │   └── page.tsx              # Zones Management
│   │   ├── capacity/
│   │   │   └── page.tsx              # Capacity Management
│   │   ├── stock/
│   │   │   └── page.tsx              # Warehouse Stock
│   │   └── batches/
│   │       └── page.tsx               # Batch Management
│   └── create/
│       └── page.tsx                  # Create Warehouse
├── plants/
│   ├── page.tsx                      # Plant List
│   ├── [id]/
│   │   ├── page.tsx                  # Plant Details
│   │   ├── production-lines/
│   │   │   └── page.tsx              # Production Lines
│   │   └── machines/
│   │       └── page.tsx               # Machines
│   └── create/
│       └── page.tsx                  # Create Plant
├── material-requests/
│   ├── page.tsx                      # Material Requests List
│   ├── [id]/
│   │   ├── page.tsx                  # Request Details
│   │   └── approve/
│   │       └── page.tsx              # Approval Page
│   └── create/
│       └── page.tsx                  # Create Request
├── material-transfers/
│   ├── page.tsx                      # Transfers List
│   ├── [id]/
│   │   └── page.tsx                  # Transfer Details
│   └── receive/
│       └── [id]/
│           └── page.tsx              # Receive Transfer
├── receiving/
│   ├── page.tsx                      # Receiving List
│   ├── [id]/
│   │   ├── page.tsx                  # Receiving Details
│   │   └── quality-check/
│   │       └── page.tsx              # Quality Check
│   └── create/
│       └── page.tsx                  # Create Receiving
├── batches/
│   ├── page.tsx                      # Batch List
│   ├── [id]/
│   │   └── page.tsx                  # Batch Details
│   └── expiring/
│       └── page.tsx                  # Expiring Batches
├── bom/
│   ├── page.tsx                      # BOM List
│   ├── [id]/
│   │   ├── page.tsx                  # BOM Details
│   │   └── items/
│   │       └── page.tsx              # BOM Items
│   └── create/
│       └── page.tsx                  # Create BOM
├── work-orders/
│   ├── page.tsx                      # Work Orders List
│   ├── [id]/
│   │   ├── page.tsx                  # Work Order Details
│   │   └── schedule/
│   │       └── page.tsx              # Schedule View
│   └── create/
│       └── page.tsx                  # Create Work Order
├── production-orders/
│   ├── page.tsx                      # Production Orders List
│   ├── [id]/
│   │   ├── page.tsx                  # Production Order Details
│   │   ├── materials/
│   │   │   └── page.tsx              # Material Issue
│   │   └── complete/
│   │       └── page.tsx              # Complete Production
│   └── create/
│       └── page.tsx                  # Create Production Order
├── quality/
│   ├── page.tsx                      # Quality Inspections
│   ├── [id]/
│   │   └── page.tsx                  # Inspection Details
│   └── create/
│       └── page.tsx                  # Create Inspection
├── waste/
│   ├── page.tsx                      # Waste Records
│   ├── [id]/
│   │   └── page.tsx                  # Waste Details
│   └── create/
│       └── page.tsx                  # Record Waste
├── costing/
│   ├── page.tsx                      # Production Costing
│   └── reports/
│       └── page.tsx                  # Cost Reports
└── reports/
    ├── page.tsx                      # Reports Dashboard
    ├── production/
    │   └── page.tsx                  # Production Reports
    ├── efficiency/
    │   └── page.tsx                  # Efficiency Reports
    ├── quality/
    │   └── page.tsx                  # Quality Reports
    ├── waste/
    │   └── page.tsx                  # Waste Reports
    ├── material-flow/
    │   └── page.tsx                  # Material Flow Reports
    └── warehouse/
        └── page.tsx                  # Warehouse Reports
```

---

## 🧩 Frontend Components

### Warehouse Components

```typescript
// components/factory/warehouses/
├── WarehouseList.tsx
├── WarehouseCard.tsx
├── WarehouseForm.tsx
├── WarehouseDetails.tsx
├── WarehouseZones.tsx
├── ZoneForm.tsx
├── WarehouseCapacity.tsx
├── CapacityAlert.tsx
├── WarehouseStock.tsx
└── WarehouseStats.tsx
```

### Material Request Components

```typescript
// components/factory/material-requests/
├── MaterialRequestList.tsx
├── MaterialRequestCard.tsx
├── MaterialRequestForm.tsx
├── MaterialRequestDetails.tsx
├── MaterialRequestItems.tsx
├── MaterialRequestApproval.tsx
├── MaterialRequestRelease.tsx
└── StockValidation.tsx
```

### Material Transfer Components

```typescript
// components/factory/material-transfers/
├── MaterialTransferList.tsx
├── MaterialTransferCard.tsx
├── MaterialTransferForm.tsx
├── MaterialTransferDetails.tsx
├── MaterialTransferReceive.tsx
└── TransferItems.tsx
```

### Receiving Components

```typescript
// components/factory/receiving/
├── ReceivingList.tsx
├── ReceivingForm.tsx
├── ReceivingDetails.tsx
├── ReceivingItems.tsx
├── QualityCheckForm.tsx
└── BatchCreation.tsx
```

### Batch Components

```typescript
// components/factory/batches/
├── BatchList.tsx
├── BatchCard.tsx
├── BatchDetails.tsx
├── BatchForm.tsx
├── BatchSelector.tsx
└── ExpiringBatchesAlert.tsx
```

### Production Components

```typescript
// components/factory/production/
├── WorkOrderList.tsx
├── WorkOrderForm.tsx
├── WorkOrderScheduler.tsx
├── ProductionOrderList.tsx
├── ProductionOrderForm.tsx
├── MaterialIssueForm.tsx
├── ProductionProgress.tsx
└── ProductionCompletion.tsx
```

### Quality Components

```typescript
// components/factory/quality/
├── QualityInspectionList.tsx
├── QualityInspectionForm.tsx
├── QualityInspectionDetails.tsx
├── DefectTracker.tsx
└── QualityMetrics.tsx
```

### Reports Components

```typescript
// components/factory/reports/
├── ProductionSummaryReport.tsx
├── EfficiencyReport.tsx
├── QualityReport.tsx
├── WasteReport.tsx
├── MaterialFlowReport.tsx
├── WarehouseReport.tsx
└── CostAnalysisReport.tsx
```

---

## 🔌 API Endpoints Summary

### Warehouses
```
POST   /api/warehouses
GET    /api/warehouses
GET    /api/warehouses/:id
PUT    /api/warehouses/:id
DELETE /api/warehouses/:id
PATCH  /api/warehouses/:id/capacity
GET    /api/warehouses/:id/capacity
GET    /api/warehouses/:id/alerts
PATCH  /api/warehouses/:id/manager
GET    /api/warehouses/:id/stats
```

### Warehouse Zones
```
POST   /api/warehouses/:warehouseId/zones
GET    /api/warehouses/:warehouseId/zones
GET    /api/zones/:id
PUT    /api/zones/:id
DELETE /api/zones/:id
```

### Plants
```
POST   /api/plants
GET    /api/plants
GET    /api/plants/:id
PUT    /api/plants/:id
DELETE /api/plants/:id
PATCH  /api/plants/:id/manager
GET    /api/plants/:id/stats
```

### Batches
```
POST   /api/batches
GET    /api/batches
GET    /api/batches/:id
PUT    /api/batches/:id
PATCH  /api/batches/:id/consume
GET    /api/batches/expiring
PATCH  /api/batches/:id/quality-check
```

### Material Requests
```
POST   /api/material-requests
GET    /api/material-requests
GET    /api/material-requests/:id
PUT    /api/material-requests/:id
DELETE /api/material-requests/:id
POST   /api/material-requests/:id/submit
POST   /api/material-requests/:id/approve
POST   /api/material-requests/:id/reject
POST   /api/material-requests/:id/release
POST   /api/material-requests/:id/items
PUT    /api/material-requests/:id/items/:itemId
DELETE /api/material-requests/:id/items/:itemId
GET    /api/material-requests/:id/validate-stock
GET    /api/material-requests/:id/check-capacity
```

### Material Transfers
```
POST   /api/material-transfers
GET    /api/material-transfers
GET    /api/material-transfers/:id
POST   /api/material-transfers/:id/receive
POST   /api/material-transfers/:id/cancel
```

### Receiving
```
POST   /api/receiving
GET    /api/receiving
GET    /api/receiving/:id
POST   /api/receiving/:id/items
POST   /api/receiving/:id/quality-check
POST   /api/receiving/:id/accept
POST   /api/receiving/:id/reject
```

### Production Orders
```
POST   /api/production-orders
GET    /api/production-orders
GET    /api/production-orders/:id
PUT    /api/production-orders/:id
DELETE /api/production-orders/:id
POST   /api/production-orders/:id/start
PATCH  /api/production-orders/:id/progress
POST   /api/production-orders/:id/complete
POST   /api/production-orders/:id/cancel
POST   /api/production-orders/:id/issue-material
GET    /api/production-orders/:id/material-requirements
GET    /api/production-orders/:id/issued-materials
POST   /api/production-orders/:id/transfer-finished-goods
```

### Batches
```
POST   /api/batches
GET    /api/batches
GET    /api/batches/:id
PUT    /api/batches/:id
PATCH  /api/batches/:id/consume
GET    /api/batches/expiring
GET    /api/batches/expiring/:days
PATCH  /api/batches/:id/quality-check
PATCH  /api/batches/:id/status
GET    /api/batches/product/:productId
GET    /api/batches/warehouse/:warehouseId
```

### Shifts
```
POST   /api/shifts
GET    /api/shifts
GET    /api/shifts/:id
PUT    /api/shifts/:id
DELETE /api/shifts/:id
PATCH  /api/shifts/:id/activate
PATCH  /api/shifts/:id/deactivate
```

### Production Lines
```
POST   /api/production-lines
GET    /api/production-lines
GET    /api/production-lines/:id
PUT    /api/production-lines/:id
DELETE /api/production-lines/:id
GET    /api/production-lines/plant/:plantId
PATCH  /api/production-lines/:id/efficiency
GET    /api/production-lines/:id/capacity
```

### Machines
```
POST   /api/machines
GET    /api/machines
GET    /api/machines/:id
PUT    /api/machines/:id
DELETE /api/machines/:id
PATCH  /api/machines/:id/status
POST   /api/machines/:id/maintenance
GET    /api/machines/:id/maintenance
GET    /api/machines/:id/maintenance-history
```

---

## 🔐 Permissions Structure

### Warehouse Permissions
- `warehouses.create`
- `warehouses.view`
- `warehouses.update`
- `warehouses.delete`
- `warehouses.manage_capacity`
- `warehouses.assign_manager`

### Material Request Permissions
- `material_requests.create`
- `material_requests.view`
- `material_requests.update`
- `material_requests.approve`
- `material_requests.release`

### Receiving Permissions
- `receiving.create`
- `receiving.view`
- `receiving.quality_check`
- `receiving.accept`
- `receiving.reject`

### Production Permissions
- `production_orders.create`
- `production_orders.view`
- `production_orders.start`
- `production_orders.complete`
- `production_orders.issue_material`

### Quality Permissions
- `quality.create`
- `quality.view`
- `quality.update`
- `quality.approve`
- `quality.reject`

### Batch Permissions
- `batches.create`
- `batches.view`
- `batches.update`
- `batches.consume`
- `batches.quality_check`

### Plant Permissions
- `plants.create`
- `plants.view`
- `plants.update`
- `plants.delete`
- `plants.assign_manager`

### Production Line Permissions
- `production_lines.create`
- `production_lines.view`
- `production_lines.update`
- `production_lines.delete`

### Machine Permissions
- `machines.create`
- `machines.view`
- `machines.update`
- `machines.delete`
- `machines.schedule_maintenance`

### Shift Permissions
- `shifts.create`
- `shifts.view`
- `shifts.update`
- `shifts.delete`

### BOM Permissions
- `bom.create`
- `bom.view`
- `bom.update`
- `bom.delete`
- `bom.approve`

### Work Order Permissions
- `work_orders.create`
- `work_orders.view`
- `work_orders.update`
- `work_orders.delete`
- `work_orders.schedule`
- `work_orders.assign`
- `work_orders.start`
- `work_orders.complete`

### Production Order Permissions
- `production_orders.create`
- `production_orders.view`
- `production_orders.update`
- `production_orders.delete`
- `production_orders.start`
- `production_orders.complete`
- `production_orders.issue_material`

### Waste Permissions
- `waste.create`
- `waste.view`
- `waste.update`
- `waste.delete`

### Costing Permissions
- `costing.calculate`
- `costing.view`
- `costing.reports`

### Reports Permissions
- `reports.production`
- `reports.efficiency`
- `reports.quality`
- `reports.waste`
- `reports.material_flow`
- `reports.warehouse`

---

## 🔗 Integration with Existing Systems

### StockTransaction Integration

All factory operations must create StockTransaction records for audit and tracking:

1. **Receiving → StockTransaction**
   - Type: `RECEIPT`
   - Created when ReceivingRecord is accepted
   - Links: `receivingRecordId`, `warehouseId` (as `toLocationId`), `productId`, `quantity`
   - Updates: WarehouseStockBalance

2. **Material Transfer → StockTransaction**
   - Type: `TRANSFER`
   - Created when MaterialTransfer is received
   - Links: `materialTransferId`, `sourceWarehouseId` (as `fromLocationId`), `destinationWarehouseId` (as `toLocationId`)
   - Updates: WarehouseStockBalance (both source and destination)

3. **Material Issue → StockTransaction**
   - Type: `ISSUE`
   - Created when MaterialIssue is created
   - Links: `materialIssueId`, `warehouseId` (as `fromLocationId`), `productId`, `batchId`, `quantity`
   - Updates: WarehouseStockBalance, Batch

4. **Production Completion → StockTransaction**
   - Type: `RECEIPT`
   - Created when ProductionOrder is completed
   - Links: `productionOrderId`, `dispatchWarehouseId` (as `toLocationId`), `productId`, `goodQuantity`
   - Updates: WarehouseStockBalance (dispatch warehouse)

### WarehouseStockBalance vs StockBalance

- **StockBalance** (existing): Location-based stock tracking for general inventory
- **WarehouseStockBalance** (new): Warehouse/zone/batch-based stock tracking for factory operations
- Both systems coexist and can be synchronized if needed
- Factory operations primarily use WarehouseStockBalance
- General inventory operations use StockBalance

### Capacity Management Integration

1. **Capacity Calculation Service**
   ```typescript
   @Injectable()
   export class CapacityService {
     async calculateUsedCapacity(tenantClient: PrismaClient, warehouseId: string): Promise<number>
     async calculateAvailableCapacity(tenantClient: PrismaClient, warehouseId: string): Promise<number>
     async updateCapacity(tenantClient: PrismaClient, warehouseId: string): Promise<void>
     async checkCapacityAlerts(tenantClient: PrismaClient, warehouseId: string): Promise<WarehouseCapacityAlert[]>
     async createCapacityAlert(tenantClient: PrismaClient, warehouseId: string, alertLevel: CapacityAlertLevel): Promise<WarehouseCapacityAlert>
   }
   ```

2. **Capacity Update Triggers**
   - On ReceivingRecord acceptance
   - On MaterialTransfer receipt
   - On ProductionOrder completion (finished goods)
   - Scheduled background job (hourly)

### Batch FIFO Selection Algorithm

```typescript
async selectBatchesFIFO(
  tenantClient: PrismaClient,
  productId: string,
  warehouseId: string,
  zoneId: string | null,
  quantity: number
): Promise<BatchSelection[]> {
  // 1. Get all active batches for product in warehouse/zone
  // 2. Filter by status = ACTIVE and availableQuantity > 0
  // 3. Sort by:
  //    - expiryDate ASC (nulls last)
  //    - receivedDate ASC
  //    - manufacturingDate ASC (nulls last)
  // 4. Select batches until quantity is met
  // 5. Return batch selections with quantities
}
```

### Reserved Quantity Management

1. **Reserve on Approval**
   - When MaterialRequest is approved, reserve stock
   - Update `WarehouseStockBalance.reservedQuantity += approvedQuantity`
   - Update `WarehouseStockBalance.availableQuantity = quantity - reservedQuantity`

2. **Release on Transfer**
   - When MaterialTransfer is created, release reservation
   - Update `WarehouseStockBalance.reservedQuantity -= transferredQuantity`
   - Update `WarehouseStockBalance.quantity -= transferredQuantity`

3. **Clear on Rejection**
   - When MaterialRequest is rejected, clear reservation
   - Update `WarehouseStockBalance.reservedQuantity -= requestedQuantity`

---

**Document Version:** 1.1  
**Last Updated:** 2025-01-XX  
**Related Documents:**
- FACTORY_MANAGEMENT_DATABASE_SCHEMA.md
- FACTORY_MANAGEMENT_PHASES.md

