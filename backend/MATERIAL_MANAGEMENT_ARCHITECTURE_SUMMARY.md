# Material Management Module - Architecture Summary

## SECTION 1: BUSINESS PURPOSE

**Material Requests**: Production/operations request materials from warehouse. Used by Production Managers (create), Warehouse Managers (approve), Storekeepers (fulfill). Connects to Production Orders, Stock Ledger, Batches, Audit.

**Material Transfers**: Move stock between warehouses/plants. Used by Warehouse Managers (create/approve), Logistics (execute), Receivers (confirm). Connects to Material Requests, Stock Ledger, Batches, Warehouse Capacity.

**Material Receiving**: Receive goods from suppliers/transfers with quality control. Used by Receiving Clerks (receive), QA Inspectors (quality check), Warehouse Managers (approve). Connects to Purchase Orders, Material Transfers, Stock Ledger, Batches, Quality Inspections.

---

## SECTION 2: REAL-TIME OPERATION FLOW

**Material Request Flow**: Production needs 100kg Steel → Storekeeper creates request (DRAFT) → Submits (PENDING) → Warehouse Manager approves (APPROVED, stock availability checked) → Storekeeper fulfills (FULFILLED, stock deducted via FIFO from warehouse/zone, StockLedger entry created) → Inventory updated.

**Material Transfer Flow**: Warehouse A → Warehouse B transfer → Manager creates transfer (PENDING) → Approver approves (APPROVED) → Logistics starts (IN_TRANSIT, stock deducted from source via FIFO, batch info preserved) → Receiver confirms (RECEIVED, stock added to destination with same batch, damaged quantity tracked separately) → Inventory updated at both locations.

**Material Receiving Flow**: Supplier delivers goods → Receiving Clerk creates receiving (PENDING) → QA inspects (INSPECTING, quality records created) → QA approves/rejects (APPROVED/REJECTED) → Warehouse Manager completes (COMPLETED, only approved items added to stock via StockLedger, batches auto-created if batch number/expiry provided) → Inventory updated.

---

## SECTION 3: STATE MACHINE & TRANSITIONS

**Material Requests**: DRAFT (editable) → PENDING (submitted, locked) → APPROVED (stock checked, can reserve) → FULFILLED (stock deducted, terminal) | REJECTED (terminal) | CANCELLED (only from PENDING/APPROVED). **DB Changes**: APPROVED sets `approvedDate`, `approvedById`; FULFILLED sets `fulfilledDate`, `fulfilledById`, creates StockLedger OUT entries, updates WarehouseStockBalance. **Stock Reservation**: Currently checked on approval, actual deduction on fulfillment (FIFO enforced).

**Material Transfers**: PENDING → APPROVED → IN_TRANSIT (stock deducted from source, TRANSFER_OUT ledger entry) → RECEIVED (stock added to destination, TRANSFER_IN ledger entry, batch preserved) | CANCELLED (only from PENDING/APPROVED). **DB Changes**: IN_TRANSIT deducts source stock, RECEIVED adds destination stock, both preserve batch via StockLedgerService.

**Material Receiving**: PENDING → INSPECTING → APPROVED → COMPLETED (stock added, IN ledger entry) | REJECTED (terminal) | QUARANTINE (can move to APPROVED/REJECTED). **DB Changes**: COMPLETED adds stock only for approved items, creates batches if batchNumber/expiryDate provided, updates WarehouseStockBalance.

---

## SECTION 4: FRONTEND FLOW (UI → API)

**Material Requests Pages**: All Requests (table with filters: status, type, plant, date range), Create Request (form: type, priority, plant, requiredDate, items array), Drafts (PENDING status filter), Pending Approval (PENDING with approve/reject buttons), Approved (APPROVED with fulfill button), Rejected/Completed (read-only). **APIs**: `POST /material-requests` (create, validates plant/products), `PATCH /material-requests/:id` (update draft), `POST /material-requests/:id/approve` (approves, checks stock), `POST /material-requests/:id/reject` (rejects), `POST /material-requests/:id/fulfill` (fulfills, deducts stock via FIFO).

**Material Transfers Pages**: All Transfers (table with source/destination, status), Create Transfer (form: type, source/destination locations, items), Pending (PENDING with approve button), In Transit (IN_TRANSIT with receive button), Received (read-only). **APIs**: `POST /material-transfers` (create), `POST /material-transfers/:id/approve` (approves), `POST /material-transfers/:id/start` (starts transfer, deducts source stock), `POST /material-transfers/:id/receive` (receives, adds destination stock, handles damaged quantity).

**Material Receiving Pages**: All Receiving (table with warehouse, supplier, status), Create Receiving (form: warehouse, supplier/PO/transfer link, items with batch fields), Pending (PENDING with start inspection button), Quality Check (INSPECTING with approve/reject/quarantine), Accepted (APPROVED with complete button). **APIs**: `POST /factory-receiving` (create), `POST /factory-receiving/:id/start-inspection` (starts inspection), `POST /factory-receiving/:id/approve` (approves), `POST /factory-receiving/:id/complete` (completes, adds stock for approved items only).

**Button Logic**: Approve/Reject only visible for PENDING status to users with `approve` permission. Fulfill/Receive/Complete only visible for APPROVED status. Cancel only for PENDING/APPROVED.

---

## SECTION 5: BACKEND LOGIC (CORE ENGINE)

**Core Services**: `MaterialRequestsService` (create, approve, fulfill), `MaterialTransfersService` (create, approve, start, receive), `FactoryReceivingService` (create, inspect, approve, complete), `StockLedgerService` (single source of truth for stock movements, enforces FIFO, batch tracking, expiry checks).

**Transaction Boundaries**: All stock movements wrapped in `$transaction` (Prisma). Approve → Fulfill: separate transactions (approval checks stock, fulfillment deducts). Transfer: IN_TRANSIT and RECEIVED in separate transactions (source deduction atomic, destination addition atomic). Receiving: COMPLETED in single transaction (all approved items added atomically).

**Stock Reservation**: Currently stock is checked on approval but not reserved (reservedQuantity field exists in WarehouseStockBalance but not actively used). Future: On APPROVED, increment `reservedQuantity`, decrement `availableQuantity`. On FULFILLED, decrement `reservedQuantity` and `quantity`. On REJECTED/CANCELLED, release reservation.

**FIFO/Batch Selection**: `StockLedgerService.consumeFIFO()` queries batches by `manufacturingDate ASC`, excludes expired (unless `allowExpired=true`), consumes oldest first. Batch info preserved in StockLedger entries. Transfers preserve batch from source to destination.

**Concurrency**: Row-level locking via `findUnique({ ... forUpdate: true })` in StockLedgerService. Transaction isolation prevents double-spending. Optimistic locking on status transitions (check status before update).

**Rollback**: Transactions auto-rollback on error. Manual rollback: Cancel APPROVED request releases reservation (if implemented). Cancel IN_TRANSIT transfer: reverse source deduction (future enhancement).

**Audit**: All state changes logged via `AuditService.log()` (entity, action, before/after, userId, timestamp). Stored in `AuditLog` table.

---

## SECTION 6: DATABASE DESIGN

**MaterialRequest**: `id`, `requestNumber` (unique), `status`, `requestType`, `priority`, `requiredDate`, `plantId`, `productionOrderId`, `requestedById`, `approvedById`, `fulfilledById`, `tenantId`. **MaterialRequestItem**: `materialRequestId`, `materialId`, `requestedQuantity`, `approvedQuantity`, `fulfilledQuantity`. **Relations**: Plant, ProductionOrder, User (requester/approver/fulfiller), Product (items).

**MaterialTransfer**: `id`, `transferNumber` (unique), `status`, `transferType`, `sourceLocationType/Id`, `destinationLocationType/Id`, `scheduledDate`, `transporterId`, `tenantId`. **MaterialTransferItem**: `materialTransferId`, `materialId`, `quantity`, `actualQuantity`, `damagedQuantity`. **Relations**: User (requester/approver/transporter/receiver), Warehouse/Plant (source/destination).

**FactoryReceiving**: `id`, `receivingNumber` (unique), `status`, `receivingType`, `warehouseId`, `purchaseOrderId`, `materialTransferId`, `supplierId`, `receivedById`, `inspectedById`, `approvedById`, `completedById`, `tenantId`. **FactoryReceivingItem**: `factoryReceivingId`, `materialId`, `receivedQuantity`, `rejectedQuantity`, `batchNumber`, `expiryDate`. **Relations**: Warehouse, PurchaseOrder, MaterialTransfer, Supplier, User, Product.

**Data Integrity**: Foreign keys enforce referential integrity. Unique constraints on requestNumber/transferNumber/receivingNumber. Compound unique on WarehouseStockBalance `[warehouseId, zoneId, productId, batchId]`. Status enums prevent invalid values. Transactions ensure atomicity.

---

## SECTION 7: INVENTORY IMPACT

**Stock Reservation**: Currently NOT implemented (checked but not reserved). Future: On MaterialRequest APPROVED → increment `WarehouseStockBalance.reservedQuantity`, decrement `availableQuantity`. On FULFILLED → decrement `reservedQuantity` and `quantity` (actual deduction). On REJECTED/CANCELLED → decrement `reservedQuantity`, increment `availableQuantity` (release).

**Stock Physically Reduced**: MaterialRequest FULFILLED (OUT transaction, FIFO), MaterialTransfer IN_TRANSIT (TRANSFER_OUT, FIFO from source), MaterialReceiving REJECTED items (not added, considered waste).

**Stock Added**: MaterialReceiving COMPLETED (IN transaction, batches auto-created), MaterialTransfer RECEIVED (TRANSFER_IN, batch preserved), Purchase Order received (IN transaction).

**Stock Released**: MaterialRequest REJECTED/CANCELLED (if reservation implemented, release `reservedQuantity`), MaterialTransfer CANCELLED before IN_TRANSIT (no stock moved yet).

**Available Stock**: `WarehouseStockBalance.availableQuantity = quantity - reservedQuantity`. Used for availability checks.

**Reserved Stock**: `WarehouseStockBalance.reservedQuantity` (currently 0, future: reserved for approved requests).

**In-Transit Stock**: MaterialTransfer IN_TRANSIT status. Stock deducted from source, not yet at destination. Tracked via StockLedger entries with `referenceType='MATERIAL_TRANSFER'`, `transactionType=TRANSFER_OUT`.

---

## SECTION 8: EDGE CASES & FAILURE SCENARIOS

**Partial Transfer**: MaterialTransferItem supports `actualQuantity < quantity`, `damagedQuantity`. On receive, only `actualQuantity - damagedQuantity` added to destination. Damaged quantity already deducted from source (considered loss).

**Partial Receiving**: FactoryReceivingItem supports `rejectedQuantity`. Only `receivedQuantity - rejectedQuantity` added to stock on COMPLETED. Rejected items don't enter inventory.

**Rejection After Transfer**: If MaterialTransfer RECEIVED but destination rejects → Create reverse transfer or adjustment. Stock already at destination, manual correction needed.

**Quality Failure**: FactoryReceiving REJECTED → No stock added. QUARANTINE → Can move to APPROVED (stock added) or REJECTED (no stock). Quality inspection records stored in `QualityInspection` table.

**Stock Mismatch**: Physical count differs from system → Create StockLedger ADJUSTMENT transaction. Reconcile via `StockLedgerService.recordMovement()` with `movementType=ADJUSTMENT`.

**Concurrent Requests**: Row-level locking in StockLedgerService prevents double-spending. Transaction isolation ensures atomicity. If two requests compete for same batch, FIFO order determines winner.

**Network/API Failure**: Frontend retry logic (TanStack Query). Backend idempotent operations (status checks prevent duplicate transitions). Transaction rollback on error. Manual reconciliation via audit logs.

---

## SECTION 9: REAL-TIME EVENTS & NOTIFICATIONS

**Notifications**: Warehouse Manager notified on MaterialRequest PENDING (approval needed). Production Manager notified on APPROVED (ready to fulfill). Receiver notified on MaterialTransfer IN_TRANSIT (receiving needed). QA notified on FactoryReceiving PENDING/INSPECTING (inspection needed).

**Events**: Status transitions trigger events (future: event bus/webhooks). Audit logs capture all changes. Real-time dashboard updates via polling (TanStack Query refetch) or WebSocket (future).

**Status Refresh**: Frontend uses TanStack Query with `refetchInterval` for active transfers/receivings. Manual refresh buttons. WebSocket for real-time updates (future enhancement).

---

## SECTION 10: FUTURE EXTENSIONS

**Barcode Scanning**: Mobile app scans product/warehouse/zone/batch barcodes. API endpoints accept barcode input, resolve to IDs. Receiving/Transfer workflows support barcode input.

**Mobile Warehouse App**: React Native app for warehouse operations. Offline support, sync on reconnect. Barcode scanning, quick receive/transfer, stock lookup.

**Auto-Reorder**: MaterialRequest triggers when stock below reorder level. Auto-create Purchase Order. Integration with supplier APIs.

**Production BOM Integration**: MaterialRequest linked to Production Order BOM. Auto-calculate required materials from BOM. Validate against available stock.

**Financial Valuation**: Track cost per batch (FIFO cost). MaterialRequest fulfillment records cost (from batch cost). MaterialTransfer tracks cost movement. MaterialReceiving records purchase cost. Financial reports: COGS, inventory valuation.

**SAP-like GRN Logic**: Goods Receipt Note (GRN) = FactoryReceiving. Support multiple GRNs per Purchase Order. Partial GRN, quality hold, batch splitting. Integration with accounting module for invoice matching.

---

## IMPLEMENTATION NOTES

- **Current Gap**: Stock reservation not fully implemented (checked but not reserved on approval).
- **Enhancement Needed**: Implement `reservedQuantity` update on MaterialRequest APPROVED.
- **Batch Preservation**: Already implemented in transfers (batch info preserved from source to destination).
- **FIFO Enforcement**: Already implemented in StockLedgerService for all OUT transactions.
- **Multi-Warehouse**: Already supported (warehouseId/zoneId in all operations).
- **Audit Compliance**: Already implemented (all changes logged to AuditLog).

