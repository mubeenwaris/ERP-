# 🏭 Factory Management System - Complete Frontend Implementation Plan

## 📋 Table of Contents
1. [Overview](#overview)
2. [Current Status](#current-status)
3. [Complete Page Structure](#complete-page-structure)
4. [Modals & Dialogs](#modals--dialogs)
5. [Components Library](#components-library)
6. [Dummy Data Requirements](#dummy-data-requirements)
7. [User Flows](#user-flows)
8. [Implementation Phases](#implementation-phases)
9. [Technical Specifications](#technical-specifications)

---

## 🎯 Overview

This document provides a **complete frontend implementation plan** for the Factory Management System with **dummy data** for all pages, modals, and features required to run a factory management product correctly and perfectly.

### ⚠️ Important: Frontend-Only Implementation
This plan is designed for **frontend-only implementation** with **dummy data**. All pages, modals, and features should work independently of the backend:
- Use React Query hooks with dummy data fallback
- All CRUD operations simulated with dummy data
- No actual API calls required (but structure ready for future integration)
- All data relationships maintained in dummy data generators
- Complete user flows work end-to-end with dummy data

### Key Requirements
- ✅ Every page with complete UI/UX
- ✅ All modals and dialogs
- ✅ Dummy data for all features
- ✅ Complete user flows
- ✅ Responsive design
- ✅ Simulated real-time updates
- ✅ Export/Import functionality (client-side)
- ✅ Reports and analytics (with dummy data)
- ✅ All sidebar navigation pages implemented
- ✅ All status/type filters working

---

## 📊 Current Status

### ✅ Already Implemented (Phase 1 - Complete)
- ✅ Factory Dashboard (`/dashboard/factory`)
- ✅ Warehouse List Page (`/dashboard/factory/warehouses`)
- ✅ Warehouse Details Page (`/dashboard/factory/warehouses/[id]`)
- ✅ Warehouse Edit Page (`/dashboard/factory/warehouses/[id]/edit`)
- ✅ Warehouse Zones Page (`/dashboard/factory/warehouses/[id]/zones`)
- ✅ Warehouse Capacity Page (`/dashboard/factory/warehouses/[id]/capacity`)
- ✅ Zones List Page (`/dashboard/factory/zones`)
- ✅ Warehouse Modals (Create, Edit, Delete, Assign Manager)
- ✅ Zone Modals (Create, Edit, Delete)
- ✅ Dummy Data for Warehouses and Zones

### ✅ Partially Implemented (Phase 2 - In Progress)
- ✅ Material Requests List Page (`/dashboard/factory/material-requests`)
- ✅ Create Material Request Page (`/dashboard/factory/material-requests/create`)
- ✅ Material Request Details Page (`/dashboard/factory/material-requests/[id]`)
- ✅ Material Transfers List Page (`/dashboard/factory/material-transfers`)
- ✅ Create Material Transfer Page (`/dashboard/factory/material-transfers/create`)
- ✅ Material Transfer Details Page (`/dashboard/factory/material-transfers/[id]`)
- ✅ Material Receiving List Page (`/dashboard/factory/receiving`)
- ✅ Create Material Receiving Page (`/dashboard/factory/receiving/create`)
- ✅ Material Receiving Details Page (`/dashboard/factory/receiving/[id]`)
- ✅ Dummy Data for Material Requests, Transfers, and Receiving

### ⏳ To Be Implemented
- **Phase 2 Remaining:**
  - Plants Module (List, Create, Details, Production Lines, Machines)
  - Warehouse Stock Pages (Overview, By Warehouse, By Zone, Transactions, Alerts)
  
- **Phase 3:**
  - Batches Module (List, Details, Expiring Batches with filters)
  
- **Phase 4:**
  - BOM Module (List, Create, Details, Clone, Version Management)
  - Work Orders Module (List, Create, Details, Schedule, Calendar View)
  
- **Phase 5:**
  - Production Orders Module (List, Create, Details, Material Issue, Progress Tracking)
  
- **Phase 6:**
  - Quality Control Module (Inspections, Create, Details, Filters by Type/Status)
  - Waste Management Module (List, Create, Details, Filters by Type)
  
- **Phase 7:**
  - Costing Module (Dashboard, Reports)
  - Factory Reports Module (Dashboard, All Report Types)
  
- **All Phases:**
  - Complete modals and dialogs for all modules
  - Enhanced dummy data integration
  - Complete user flows
  - Export/Import functionality
  - Advanced filtering and search
  - Charts and analytics

---

## 📄 Complete Page Structure

### 1. Factory Dashboard (`/dashboard/factory`)
**Purpose:** Main overview of factory operations

**Sections:**
- **Key Metrics Cards:**
  - Total Warehouses (with status breakdown)
  - Total Plants
  - Active Production Orders
  - Pending Material Requests
  - Capacity Utilization (overall)
  - Quality Pass Rate
  - Waste Percentage
  - On-Time Delivery Rate

- **Quick Actions:**
  - Create Warehouse
  - Create Plant
  - Create Material Request
  - Create Production Order
  - Create Work Order

- **Recent Activity Feed:**
  - Latest material requests
  - Latest production orders
  - Latest quality inspections
  - Latest transfers
  - Latest alerts

- **Charts & Graphs:**
  - Production Trend (Last 30 days)
  - Material Consumption Trend
  - Warehouse Capacity Chart
  - Quality Metrics Chart
  - Waste Trend Chart

- **Alerts & Notifications:**
  - Capacity alerts
  - Expiring batches
  - Pending approvals
  - Quality issues

**Dummy Data Needed:**
- 5-10 warehouses with various statuses
- 3-5 plants
- 20-30 production orders (various statuses)
- 15-20 material requests (pending, approved, released)
- Capacity data for all warehouses
- Quality metrics (pass/fail rates)
- Waste records
- Recent activity logs

---

### 2. Warehouses (`/dashboard/factory/warehouses`)

#### 2.1 Warehouse List Page
**Purpose:** View and manage all warehouses

**Features:**
- **Filters:**
  - Warehouse Type (STORAGE, DISPATCH)
  - Status (ACTIVE, INACTIVE, MAINTENANCE, FULL)
  - Location
  - Manager
  - Capacity Status (Normal, Warning, Critical, Full)

- **Search:**
  - By name, code, location

- **View Options:**
  - Grid view (cards)
  - Table view
  - Map view (if locations have coordinates)

- **Columns/Fields (Table View):**
  - Name
  - Code
  - Type
  - Location
  - Manager
  - Capacity (Used/Total)
  - Capacity % (with color coding)
  - Status
  - Zones Count
  - Last Updated
  - Actions (View, Edit, Delete)

- **Actions:**
  - Create Warehouse
  - Bulk Actions (Activate, Deactivate, Export)
  - Refresh

**Dummy Data Needed:**
- 10-15 warehouses
- Mix of STORAGE and DISPATCH types
- Various capacity levels
- Different managers
- Multiple locations

#### 2.2 Warehouse Details Page (`/dashboard/factory/warehouses/[id]`)
**Purpose:** Detailed view of a single warehouse

**Tabs:**
1. **Overview Tab:**
   - Basic Information
   - Capacity Summary
   - Quick Stats
   - Recent Activity

2. **Zones Tab:**
   - List of all zones
   - Zone capacity
   - Zone stock summary
   - Link to zones page

3. **Stock Tab:**
   - Product-wise stock
   - Batch-wise stock
   - Stock by zone
   - Filters and search

4. **Capacity Tab:**
   - Capacity details
   - Capacity alerts
   - Capacity history
   - Link to capacity page

5. **Alerts Tab:**
   - All capacity alerts
   - Alert history
   - Resolved alerts

6. **Settings Tab:**
   - Edit warehouse
   - Assign manager
   - Change status
   - Delete warehouse

**Dummy Data Needed:**
- Complete warehouse details
- 5-8 zones per warehouse
- Stock data for 20-30 products
- Batch data
- Capacity alerts
- Activity history

#### 2.3 Warehouse Zones Page (`/dashboard/factory/warehouses/[id]/zones`)
**Purpose:** Manage zones within a warehouse

**Features:**
- **Zone List:**
  - Grid/Table view
  - Zone cards with:
    - Name & Code
    - Type (RAW_MATERIALS, PACKAGING, FINISHED_GOODS, etc.)
    - Capacity (Used/Total)
    - Temperature & Humidity (if applicable)
    - Stock Count
    - Status

- **Actions:**
  - Create Zone
  - Edit Zone
  - Delete Zone
  - View Zone Details

- **Filters:**
  - Zone Type
  - Status
  - Capacity Status

**Dummy Data Needed:**
- 5-8 zones per warehouse
- Various zone types
- Capacity data
- Temperature/humidity data
- Stock counts

#### 2.4 Warehouse Capacity Page (`/dashboard/factory/warehouses/[id]/capacity`)
**Purpose:** Monitor and manage warehouse capacity

**Features:**
- **Capacity Overview:**
  - Total Capacity
  - Used Capacity
  - Available Capacity
  - Utilization Percentage
  - Visual gauge/chart

- **Zone-wise Capacity:**
  - List of zones with capacity
  - Zone utilization
  - Zone alerts

- **Capacity Alerts:**
  - Active alerts
  - Alert history
  - Resolve alerts

- **Capacity History:**
  - Chart showing capacity over time
  - Trends

- **Actions:**
  - Check Capacity (trigger alert check)
  - Resolve Alerts
  - Export Report

**Dummy Data Needed:**
- Capacity metrics
- Alert data
- Historical capacity data
- Zone capacity breakdown

#### 2.5 Warehouse Edit Page (`/dashboard/factory/warehouses/[id]/edit`)
**Purpose:** Edit warehouse information

**Features:**
- **Form Sections:**
  - Basic Information (Name, Code, Type)
  - Location Selection
  - Contact Information
  - Capacity Settings
  - Manager Assignment
  - Status Management

- **Actions:**
  - Save Changes
  - Cancel
  - Delete Warehouse

**Dummy Data Needed:**
- Current warehouse data
- Location options
- Manager options

#### 2.6 Zones List Page (`/dashboard/factory/zones`)
**Purpose:** View and manage all zones across all warehouses

**Features:**
- **Zone List:**
  - Grid/Table view
  - Zone cards with warehouse context
  - Filters by warehouse, type, status
  - Search functionality

- **Actions:**
  - Create Zone (with warehouse selection)
  - Edit Zone
  - Delete Zone
  - View Zone Details

**Dummy Data Needed:**
- All zones from all warehouses
- Warehouse associations
- Zone types and statuses

#### 2.7 Warehouse Stock Pages (`/dashboard/warehouse-stock`)

##### 2.7.1 Stock Overview (`/dashboard/warehouse-stock`)
**Purpose:** Overall warehouse stock summary

**Features:**
- Total stock value
- Stock by warehouse
- Stock by product category
- Low stock alerts
- Charts and graphs

##### 2.7.2 Stock by Warehouse (`/dashboard/warehouse-stock/warehouses`)
**Purpose:** View stock organized by warehouse

**Features:**
- Warehouse-wise stock breakdown
- Product counts per warehouse
- Value calculations
- Filters and search

##### 2.7.3 Stock by Zone (`/dashboard/warehouse-stock/zones`)
**Purpose:** View stock organized by zone

**Features:**
- Zone-wise stock breakdown
- Warehouse and zone context
- Product distribution
- Filters and search

##### 2.7.4 Stock Transactions (`/dashboard/warehouse-stock/transactions`)
**Purpose:** View all warehouse stock transactions

**Features:**
- Transaction history
- In/Out movements
- Batch tracking
- Date range filters

##### 2.7.5 Capacity Alerts (`/dashboard/warehouse-stock/alerts`)
**Purpose:** View and manage capacity alerts

**Features:**
- Active alerts list
- Alert severity levels
- Resolve alerts
- Alert history

**Dummy Data Needed:**
- Stock data for all warehouses
- Transaction history
- Capacity alert data
- Product and batch associations

---

### 3. Plants (`/dashboard/factory/plants`)

#### 3.1 Plant List Page
**Purpose:** View and manage all plants

**Features:**
- **Plant List:**
  - Grid/Table view
  - Plant cards with:
    - Name & Code
    - Location
    - Manager
    - Status
    - Production Lines Count
    - Active Work Orders
    - Last Activity

- **Filters:**
  - Location
  - Manager
  - Status (Active/Inactive)

- **Search:**
  - By name, code, location

- **Actions:**
  - Create Plant
  - Edit Plant
  - Delete Plant
  - View Details

**Dummy Data Needed:**
- 3-5 plants
- Various locations
- Different managers
- Production line data
- Work order counts

#### 3.2 Plant Details Page (`/dashboard/factory/plants/[id]`)
**Purpose:** Detailed view of a plant

**Tabs:**
1. **Overview:**
   - Basic Information
   - Manager Details
   - Quick Stats
   - Recent Activity

2. **Production Lines:**
   - List of production lines
   - Line status
   - Line capacity
   - Active work orders per line

3. **Work Orders:**
   - Active work orders
   - Completed work orders
   - Scheduled work orders

4. **Machines:**
   - List of machines
   - Machine status
   - Maintenance schedule

5. **Settings:**
   - Edit plant
   - Assign manager
   - Change status

**Dummy Data Needed:**
- Complete plant details
- 3-5 production lines per plant
- 10-15 work orders
- 5-10 machines per plant
- Maintenance records

---

### 4. Material Requests (`/dashboard/factory/material-requests`)

#### 4.1 Material Request List Page (`/dashboard/factory/material-requests`)
**Purpose:** View and manage material requests

**Features:**
- **Request List:**
  - Table view with columns:
    - Request Number
    - Requested By
    - Request Date
    - Plant/Warehouse
    - Items Count
    - Total Quantity
    - Status (DRAFT, PENDING, APPROVED, REJECTED, RELEASED, COMPLETED)
    - Priority
    - Actions

- **Filters:**
  - Status (All, Draft, Pending, Approved, Rejected, Released, Completed)
  - Requested By
  - Plant/Warehouse
  - Date Range
  - Priority

- **Sidebar Filter Options:**
  - All Requests
  - Drafts (`?status=DRAFT`)
  - Pending Approval (`?status=PENDING`)
  - Approved (`?status=APPROVED`)
  - Rejected (`?status=REJECTED`)
  - Released (`?status=RELEASED`)
  - Completed (`?status=COMPLETED`)

- **Status Badges:**
  - Color-coded status indicators

- **Actions:**
  - Create Material Request
  - Approve/Reject (bulk)
  - Release Materials
  - View Details
  - Export

**Dummy Data Needed:**
- 30-40 material requests
- All statuses (DRAFT, PENDING, APPROVED, REJECTED, RELEASED, COMPLETED)
- Different requesters
- Multiple plants/warehouses
- Request items (products, quantities)

#### 4.2 Create Material Request Page (`/dashboard/factory/material-requests/create`)
**Purpose:** Create a new material request

**Features:**
- **Form Sections:**
  1. **Request Information:**
     - Request Number (auto-generated)
     - Requested By (current user)
     - Request Date (auto-filled)
     - Plant/Warehouse (select)
     - Priority (LOW, MEDIUM, HIGH, URGENT)
     - Required Date
     - Notes

  2. **Items Section:**
     - Add Items button
     - Item table:
       - Product (search/select)
       - Quantity
       - Unit
       - Available Stock (from warehouse)
       - Notes
       - Remove button

  3. **Summary:**
     - Total Items
     - Total Quantity
     - Estimated Value

- **Actions:**
  - Save as Draft
  - Submit for Approval
  - Cancel

**Dummy Data Needed:**
- Product list for selection
- Warehouse stock data
- User list
- Plant/warehouse list

#### 4.3 Material Request Details Page (`/dashboard/factory/material-requests/[id]`)
**Purpose:** View and manage a material request

**Tabs:**
1. **Overview:**
   - Request Information
   - Items List
   - Status History
   - Approval Chain

2. **Stock Validation:**
   - Available stock check
   - Stock locations
   - Reservation status

3. **Release:**
   - Release materials
   - Select batches (FIFO)
   - Generate transfer

4. **History:**
   - All status changes
   - Comments
   - Attachments

**Actions:**
- Approve/Reject (if pending)
- Release Materials (if approved)
- Complete Request
- Cancel Request
- Print/Export

**Dummy Data Needed:**
- Complete request details
- Items with stock validation
- Status history
- Approval chain
- Batch data for release

---

### 5. Material Transfers (`/dashboard/factory/material-transfers`)

#### 5.1 Transfer List Page (`/dashboard/factory/material-transfers`)
**Purpose:** View and manage material transfers

**Features:**
- **Transfer List:**
  - Table with columns:
    - Transfer Number
    - From Warehouse/Zone
    - To Warehouse/Zone
    - Product Count
    - Total Quantity
    - Status (PENDING, IN_TRANSIT, RECEIVED, COMPLETED, CANCELLED)
    - Transfer Date
    - Received Date
    - Actions

- **Filters:**
  - Status (All, Pending, In Transit, Received, Completed, Cancelled)
  - From/To Warehouse
  - Date Range
  - Product

- **Sidebar Filter Options:**
  - All Transfers
  - Pending (`?status=PENDING`)
  - In Transit (`?status=IN_TRANSIT`)
  - Received (`?status=RECEIVED`)
  - Completed (`?status=COMPLETED`)
  - Cancelled (`?status=CANCELLED`)

- **Actions:**
  - Create Transfer
  - Receive Transfer
  - View Details
  - Export

**Dummy Data Needed:**
- 20-30 transfers
- All statuses (PENDING, IN_TRANSIT, RECEIVED, COMPLETED, CANCELLED)
- Different warehouses
- Transfer items

#### 5.2 Create Transfer Page (`/dashboard/factory/material-transfers/create`)
**Purpose:** Create a material transfer

**Features:**
- **Form:**
  1. **Transfer Information:**
     - Transfer Number (auto-generated)
     - From Warehouse/Zone
     - To Warehouse/Zone
     - Transfer Date
     - Expected Delivery Date
     - Notes

  2. **Items:**
     - Add items
     - Select batches (FIFO)
     - Quantities
     - Stock validation

  3. **Summary:**
     - Total items
     - Total quantity

- **Actions:**
  - Create Transfer
  - Save as Draft
  - Cancel

**Dummy Data Needed:**
- Warehouse/zone list
- Product stock data
- Batch data (FIFO selection)

#### 5.3 Transfer Details Page (`/dashboard/factory/material-transfers/[id]`)
**Purpose:** View and manage transfer

**Tabs:**
1. **Overview:**
   - Transfer Information
   - Items List
   - Status

2. **Receive:**
   - Receive items
   - Verify quantities
   - Update stock

3. **History:**
   - Status changes
   - Comments

**Actions:**
- Receive Transfer
- Complete Transfer
- Print/Export

**Dummy Data Needed:**
- Complete transfer details
- Items with batches
- Status history

---

### 6. Receiving (`/dashboard/factory/receiving`)

#### 6.1 Receiving List Page (`/dashboard/factory/receiving`)
**Purpose:** View material receiving records

**Features:**
- **Receiving List:**
  - Table with columns:
    - Receiving Number
    - Supplier
    - Received Date
    - Items Count
    - Total Quantity
    - Status (PENDING, RECEIVED, QUALITY_CHECK, ACCEPTED, REJECTED)
    - Warehouse
    - Actions

- **Filters:**
  - Status (All, Pending, Received, Quality Check, Accepted, Rejected)
  - Supplier
  - Warehouse
  - Date Range

- **Sidebar Filter Options:**
  - All Receiving
  - Pending (`?status=PENDING`)
  - Received (`?status=RECEIVED`)
  - Quality Check (`?status=QUALITY_CHECK`)
  - Accepted (`?status=ACCEPTED`)
  - Rejected (`?status=REJECTED`)

- **Actions:**
  - Create Receiving
  - Accept Receiving
  - Quality Check
  - View Details

**Dummy Data Needed:**
- 25-35 receiving records
- Various suppliers
- All statuses (PENDING, RECEIVED, QUALITY_CHECK, ACCEPTED, REJECTED)
- Receiving items

#### 6.2 Create Receiving Page (`/dashboard/factory/receiving/create`)
**Purpose:** Record material receiving

**Features:**
- **Form:**
  1. **Receiving Information:**
     - Receiving Number (auto-generated)
     - Supplier (select)
     - Purchase Order (optional, link)
     - Received Date
     - Warehouse (select)
     - Zone (select)
     - Notes

  2. **Items:**
     - Add items
     - Product
     - Quantity
     - Unit
     - Batch Number (auto-generate or manual)
     - Manufacturing Date
     - Expiry Date
     - Quality Status

  3. **Summary:**
     - Total items
     - Total quantity

- **Actions:**
  - Save Receiving
  - Submit for Quality Check
  - Accept & Create Batches
  - Cancel

**Dummy Data Needed:**
- Supplier list
- Product list
- Warehouse/zone list
- Purchase order data (optional)

#### 6.3 Receiving Details Page (`/dashboard/factory/receiving/[id]`)
**Purpose:** View and manage receiving

**Tabs:**
1. **Overview:**
   - Receiving Information
   - Items List
   - Status

2. **Quality Check:**
   - Quality inspection
   - Accept/Reject items
   - Quality notes

3. **Batches:**
   - Generated batches
   - Batch details

4. **History:**
   - Status changes
   - Comments

**Actions:**
- Quality Check
- Accept Receiving
- Reject Receiving
- Print/Export

**Dummy Data Needed:**
- Complete receiving details
- Items with quality status
- Generated batches
- Status history

---

### 7. Batches (`/dashboard/factory/batches`)

#### 7.1 Batch List Page (`/dashboard/batches`)
**Purpose:** View and manage batches

**Features:**
- **Batch List:**
  - Table with columns:
    - Batch Number
    - Product
    - Warehouse/Zone
    - Quantity
    - Available Quantity
    - Manufacturing Date
    - Expiry Date
    - Days to Expiry
    - Status
    - Actions

- **Filters:**
  - Product
  - Warehouse/Zone
  - Status (ACTIVE, EXPIRED, QUARANTINE)
  - Expiry Range
  - Expiring Soon (7, 30, 60 days)

- **Status Filter Options (Sidebar):**
  - All Batches
  - Active Batches (`?status=ACTIVE`)
  - Expired Batches (`?status=EXPIRED`)
  - Quarantine (`?status=QUARANTINE`)

- **Sort Options:**
  - By expiry date (FIFO)
  - By batch number
  - By product

- **Actions:**
  - View Details
  - Export
  - Expiring Batches Report

**Dummy Data Needed:**
- 50-100 batches
- Various products
- Different warehouses/zones
- Expiry dates (some expiring soon)
- Status data (ACTIVE, EXPIRED, QUARANTINE)

#### 7.2 Batch Details Page (`/dashboard/factory/batches/[id]`)
**Purpose:** View batch details

**Sections:**
- **Batch Information:**
  - Batch Number
  - Product Details
  - Warehouse/Zone
  - Quantities (Total, Available, Consumed)
  - Dates (Manufacturing, Expiry, Received)
  - Status

- **Stock Locations:**
  - Where batch is stored
  - Quantities per location

- **Consumption History:**
  - When batch was consumed
  - Production orders used
  - Material requests used

- **Quality Information:**
  - Quality check results
  - Quality status

**Actions:**
- Edit Batch
- View Product
- View Warehouse
- Export

**Dummy Data Needed:**
- Complete batch details
- Stock location data
- Consumption history
- Quality data

#### 7.3 Expiring Batches Page (`/dashboard/batches/expiring`)
**Purpose:** View batches expiring soon

**Features:**
- **Expiring Batches List:**
  - Filtered by expiry date
  - Grouped by days to expiry
  - Color-coded alerts

- **Filters:**
  - Days to expiry (7, 15, 30, 60, 90)
  - Product
  - Warehouse

- **Sidebar Filter Options:**
  - Expiring Batches (all)
  - Expiring in 7 Days (`?days=7`)
  - Expiring in 30 Days (`?days=30`)

- **Actions:**
  - Export Report
  - Create Material Request (to use expiring batches)

**Dummy Data Needed:**
- Batches expiring in various timeframes
- Alert indicators
- 7-day and 30-day expiry groups

---

### 8. BOM (Bill of Materials) (`/dashboard/factory/bom`)

#### 8.1 BOM List Page (`/dashboard/bom`)
**Purpose:** View and manage BOMs

**Features:**
- **BOM List:**
  - Table with columns:
    - BOM Number
    - Product (Finished Good)
    - Version
    - Items Count
    - Status (DRAFT, ACTIVE, OBSOLETE)
    - Created Date
    - Last Updated
    - Actions

- **Filters:**
  - Product
  - Status (All, Draft, Active, Obsolete)
  - Version

- **Sidebar Filter Options:**
  - All BOMs
  - Drafts (`?status=DRAFT`)
  - Active BOMs (`?status=ACTIVE`)
  - Obsolete (`?status=OBSOLETE`)

- **Actions:**
  - Create BOM
  - Clone BOM
  - View Details
  - Activate/Deactivate
  - Export

**Dummy Data Needed:**
- 15-20 BOMs
- Various products
- Different versions
- All statuses (DRAFT, ACTIVE, OBSOLETE)

#### 8.2 Create BOM Page (`/dashboard/factory/bom/create`)
**Purpose:** Create a new BOM

**Features:**
- **Form:**
  1. **BOM Information:**
     - BOM Number (auto-generated)
     - Finished Product (select)
     - Version (default: 1.0)
     - Description
     - Notes

  2. **BOM Items:**
     - Add items
     - Raw Material/Component (select)
     - Quantity per unit
     - Unit
     - Waste Percentage
     - Notes

  3. **Summary:**
     - Total items
     - Estimated cost

- **Actions:**
  - Save BOM
  - Save & Activate
  - Cancel

**Dummy Data Needed:**
- Product list (finished goods)
- Raw material list
- Unit data

#### 8.3 BOM Details Page (`/dashboard/factory/bom/[id]`)
**Purpose:** View and manage BOM

**Tabs:**
1. **Overview:**
   - BOM Information
   - Items List
   - Version History

2. **Items:**
   - Detailed items list
   - Edit items
   - Add/Remove items

3. **Usage:**
   - Work orders using this BOM
   - Production orders using this BOM

4. **Costing:**
   - Material cost breakdown
   - Total cost per unit

**Actions:**
- Edit BOM
- Create New Version
- Activate/Deactivate
- Delete BOM
- Export

**Dummy Data Needed:**
- Complete BOM details
- Items with quantities
- Version history
- Usage data
- Costing data

---

### 9. Work Orders (`/dashboard/factory/work-orders`)

#### 9.1 Work Order List Page (`/dashboard/work-orders`)
**Purpose:** View and manage work orders

**Features:**
- **Work Order List:**
  - Table with columns:
    - Work Order Number
    - Product
    - Quantity
    - Plant
    - Production Line
    - Start Date
    - End Date
    - Status (DRAFT, SCHEDULED, IN_PROGRESS, COMPLETED, CANCELLED)
    - Priority
    - Actions

- **Filters:**
  - Status (All, Draft, Scheduled, In Progress, Completed, Cancelled)
  - Plant
  - Production Line
  - Date Range
  - Priority

- **Sidebar Filter Options:**
  - All Work Orders
  - Drafts (`?status=DRAFT`)
  - Scheduled (`?status=SCHEDULED`)
  - In Progress (`?status=IN_PROGRESS`)
  - Completed (`?status=COMPLETED`)
  - Cancelled (`?status=CANCELLED`)

- **View Options:**
  - List view
  - Calendar view (Gantt chart) - Schedule page
  - Kanban board

- **Actions:**
  - Create Work Order
  - Schedule Work Orders
  - View Details
  - Export

**Dummy Data Needed:**
- 30-40 work orders
- All statuses (DRAFT, SCHEDULED, IN_PROGRESS, COMPLETED, CANCELLED)
- Different plants/lines
- Date ranges
- Priority levels

#### 9.2 Create Work Order Page (`/dashboard/factory/work-orders/create`)
**Purpose:** Create a work order

**Features:**
- **Form:**
  1. **Work Order Information:**
     - Work Order Number (auto-generated)
     - Product (select)
     - Quantity
     - BOM (auto-selected based on product)
     - Plant (select)
     - Production Line (select)
     - Priority (LOW, MEDIUM, HIGH, URGENT)
     - Start Date
     - End Date
     - Notes

  2. **Material Requirements:**
     - Auto-calculated from BOM
     - Available stock check
     - Material request link

  3. **Schedule:**
     - Production line availability
     - Machine availability
     - Scheduling conflicts

- **Actions:**
  - Save Work Order
  - Save & Schedule
  - Create Material Request
  - Cancel

**Dummy Data Needed:**
- Product list
- BOM data
- Plant/production line data
- Material availability
- Schedule data

#### 9.3 Work Order Details Page (`/dashboard/factory/work-orders/[id]`)
**Purpose:** View and manage work order

**Tabs:**
1. **Overview:**
   - Work Order Information
   - Status
   - Schedule
   - Progress

2. **Materials:**
   - Required materials
   - Material request status
   - Material issue status
   - Stock availability

3. **Production:**
   - Production progress
   - Quality checks
   - Waste records

4. **Schedule:**
   - Gantt chart view
   - Timeline
   - Dependencies

5. **History:**
   - Status changes
   - Comments
   - Attachments

**Actions:**
- Start Work Order
- Complete Work Order
- Cancel Work Order
- Create Production Order
- Print/Export

**Dummy Data Needed:**
- Complete work order details
- Material requirements
- Production progress
- Schedule data
- History

---

### 10. Production Orders (`/dashboard/factory/production-orders`)

#### 10.1 Production Order List Page (`/dashboard/production-orders`)
**Purpose:** View and manage production orders

**Features:**
- **Production Order List:**
  - Table with columns:
    - Production Order Number
    - Product
    - Quantity
    - Planned Quantity
    - Completed Quantity
    - Plant
    - Production Line
    - Start Date
    - End Date
    - Status (DRAFT, PLANNED, IN_PROGRESS, COMPLETED, CANCELLED)
    - Actions

- **Filters:**
  - Status (All, Draft, Planned, In Progress, Completed, Cancelled)
  - Plant
  - Production Line
  - Date Range
  - Product

- **Sidebar Filter Options:**
  - All Orders
  - Drafts (`?status=DRAFT`)
  - Planned (`?status=PLANNED`)
  - In Progress (`?status=IN_PROGRESS`)
  - Completed (`?status=COMPLETED`)
  - Cancelled (`?status=CANCELLED`)

- **Actions:**
  - Create Production Order
  - Start Production
  - Complete Production
  - View Details
  - Export

**Dummy Data Needed:**
- 40-50 production orders
- All statuses (DRAFT, PLANNED, IN_PROGRESS, COMPLETED, CANCELLED)
- Progress data
- Plant/line data

#### 10.2 Create Production Order Page (`/dashboard/factory/production-orders/create`)
**Purpose:** Create a production order

**Features:**
- **Form:**
  1. **Production Order Information:**
     - Production Order Number (auto-generated)
     - Work Order (optional, link)
     - Product (select)
     - Planned Quantity
     - Plant (select)
     - Production Line (select)
     - Start Date
     - End Date
     - Notes

  2. **Material Issue:**
     - Required materials (from BOM)
     - Select batches (FIFO)
     - Issue quantities
     - Stock validation

  3. **Summary:**
     - Total materials
     - Estimated cost

- **Actions:**
  - Save Production Order
  - Save & Start Production
  - Issue Materials
  - Cancel

**Dummy Data Needed:**
- Product list
- BOM data
- Batch data (FIFO)
- Stock data
- Plant/line data

#### 10.3 Production Order Details Page (`/dashboard/factory/production-orders/[id]`)
**Purpose:** View and manage production order

**Tabs:**
1. **Overview:**
   - Production Order Information
   - Status
   - Progress
   - Timeline

2. **Materials:**
   - Material issue details
   - Batches used
   - Material consumption

3. **Production:**
   - Production progress
   - Quality checks
   - Waste records
   - Completed quantity

4. **Finished Goods:**
   - Finished goods batches
   - Dispatch warehouse
   - Stock transactions

5. **History:**
   - Status changes
   - Comments
   - Attachments

**Actions:**
- Start Production
- Update Progress
- Complete Production
- Issue Materials
- Create Quality Check
- Record Waste
- Print/Export

**Dummy Data Needed:**
- Complete production order details
- Material issue data
- Production progress
- Quality data
- Waste records
- Finished goods data

---

### 11. Quality Control (`/dashboard/factory/quality`)

#### 11.1 Quality Inspection List Page (`/dashboard/quality`)
**Purpose:** View quality inspections

**Features:**
- **Inspection List:**
  - Table with columns:
    - Inspection Number
    - Type (INCOMING, IN_PROCESS, FINAL)
    - Product/Batch
    - Production Order
    - Inspector
    - Inspection Date
    - Status (PENDING, PASSED, FAILED, CONDITIONAL)
    - Actions

- **Filters:**
  - Type (All, Incoming, In-Process, Final)
  - Status (All, Pending, Passed, Failed, Conditional)
  - Inspector
  - Date Range
  - Product

- **Sidebar Filter Options:**
  - Inspections (All)
  - Pending (`?status=PENDING`)
  - Passed (`?status=PASSED`)
  - Failed (`?status=FAILED`)
  - Conditional (`?status=CONDITIONAL`)
  - Incoming (`?type=INCOMING`)
  - In-Process (`?type=IN_PROCESS`)
  - Final (`?type=FINAL`)

- **Actions:**
  - Create Inspection
  - View Details
  - Export Report

**Dummy Data Needed:**
- 30-40 quality inspections
- All types (INCOMING, IN_PROCESS, FINAL)
- All statuses (PENDING, PASSED, FAILED, CONDITIONAL)
- Inspector data

#### 11.2 Create Inspection Page (`/dashboard/factory/quality/create`)
**Purpose:** Create quality inspection

**Features:**
- **Form:**
  1. **Inspection Information:**
     - Inspection Number (auto-generated)
     - Type (select)
     - Production Order (optional)
     - Product/Batch (select)
     - Inspector (current user)
     - Inspection Date
     - Notes

  2. **Inspection Criteria:**
     - Add criteria
     - Criteria name
     - Expected value
     - Actual value
     - Pass/Fail
     - Notes

  3. **Results:**
     - Overall status
     - Pass/Fail count
     - Conditional approval

- **Actions:**
  - Save Inspection
  - Submit Results
  - Cancel

**Dummy Data Needed:**
- Product/batch list
- Production order list
- Inspection criteria templates

#### 11.3 Inspection Details Page (`/dashboard/factory/quality/[id]`)
**Purpose:** View inspection details

**Sections:**
- **Inspection Information:**
  - Basic details
  - Type
  - Status

- **Inspection Criteria:**
  - All criteria
  - Results
  - Pass/Fail indicators

- **Actions:**
  - Edit Inspection
  - Approve/Reject
  - Print/Export

**Dummy Data Needed:**
- Complete inspection details
- Criteria results
- Status history

---

### 12. Waste Management (`/dashboard/factory/waste`)

#### 12.1 Waste Records List Page (`/dashboard/factory/waste`)
**Purpose:** View waste records

**Features:**
- **Waste List:**
  - Table with columns:
    - Waste Record Number
    - Production Order
    - Product
    - Waste Type (SCRAP, DEFECT, SPOILAGE, etc.)
    - Quantity
    - Waste Percentage
    - Recorded By
    - Date
    - Actions

- **Filters:**
  - Waste Type (All, Scrap, Defect, Spoilage)
  - Production Order
  - Product
  - Date Range

- **Sidebar Filter Options:**
  - All Records
  - By Type (`?type=SCRAP`)

- **Charts:**
  - Waste by type
  - Waste trend
  - Waste by product

- **Actions:**
  - Record Waste
  - View Details
  - Export Report

**Dummy Data Needed:**
- 20-30 waste records
- All waste types (SCRAP, DEFECT, SPOILAGE)
- Production order links
- Waste percentages

#### 12.2 Record Waste Page (`/dashboard/factory/waste/create`)
**Purpose:** Record waste

**Features:**
- **Form:**
  1. **Waste Information:**
     - Waste Record Number (auto-generated)
     - Production Order (select)
     - Product (auto-filled)
     - Waste Type (select)
     - Quantity
     - Waste Percentage (auto-calculated)
     - Reason
     - Notes

  2. **Disposal:**
     - Disposal method
     - Disposal location
     - Cost

- **Actions:**
  - Save Waste Record
  - Cancel

**Dummy Data Needed:**
- Production order list
- Waste type options
- Disposal methods

#### 12.3 Waste Details Page (`/dashboard/factory/waste/[id]`)
**Purpose:** View waste record details

**Sections:**
- **Waste Information:**
  - Complete details
  - Waste type
  - Quantities

- **Disposal:**
  - Disposal information
  - Cost

- **Actions:**
  - Edit Waste Record
  - Print/Export

**Dummy Data Needed:**
- Complete waste record
- Disposal data

---

### 13. Costing (`/dashboard/factory/costing`)

#### 13.1 Costing Dashboard Page (`/dashboard/factory/costing`)
**Purpose:** View production costing overview

**Features:**
- **Cost Overview Cards:**
  - Total Production Cost
  - Material Cost
  - Labor Cost
  - Overhead Cost
  - Cost per Unit
  - Cost Variance

- **Cost Breakdown:**
  - By product
  - By production order
  - By time period
  - By plant

- **Charts:**
  - Cost trends (Last 30 days, 90 days, 1 year)
  - Cost by category (pie chart)
  - Cost comparison (bar chart)
  - Cost variance analysis

- **Quick Reports:**
  - Production cost report
  - Material cost report
  - Labor cost report
  - Overhead cost report

- **Sidebar Navigation:**
  - Cost Dashboard
  - Cost Reports

**Dummy Data Needed:**
- Cost data for production orders (40-50 orders)
- Material costs (per product, per order)
- Labor costs (per hour, per order)
- Overhead costs (fixed and variable)
- Historical cost data (last 12 months)
- Cost variance data

#### 13.2 Cost Reports Page (`/dashboard/factory/costing/reports`)
**Purpose:** Detailed cost reports

**Features:**
- **Report Types:**
  - Production Cost Report
  - Material Cost Report
  - Labor Cost Report
  - Overhead Cost Report
  - Cost Variance Report
  - Cost Analysis Report

- **Filters:**
  - Date Range (Last 7 days, 30 days, 90 days, Custom)
  - Product
  - Production Order
  - Plant
  - Cost Category

- **Report Views:**
  - Summary view
  - Detailed view
  - Comparison view

- **Export Options:**
  - PDF
  - Excel
  - CSV

**Dummy Data Needed:**
- Detailed cost breakdowns for all report types
- Variance data (actual vs planned)
- Historical comparisons
- Cost trends data

---

### 14. Factory Reports (`/dashboard/factory/reports`)

#### 14.1 Reports Dashboard Page (`/dashboard/factory/reports`)
**Purpose:** Access all factory reports

**Features:**
- **Report Categories (Sidebar Navigation):**
  1. **Reports Dashboard** - Overview of all reports
  2. **Production Reports** (`/dashboard/factory/reports/production`)
  3. **Material Reports** (`/dashboard/factory/reports/material`)
  4. **Quality Reports** (`/dashboard/factory/reports/quality`)
  5. **Waste Reports** (`/dashboard/factory/reports/waste`)
  6. **Warehouse Reports** (`/dashboard/factory/reports/warehouse`)

- **Report Cards:**
  - Production Summary Report
  - Material Consumption Report
  - Quality Analysis Report
  - Waste Analysis Report
  - Warehouse Utilization Report
  - Cost Analysis Report

- **Quick Reports:**
  - Today's Production
  - Pending Material Requests
  - Capacity Alerts
  - Expiring Batches
  - Quality Issues
  - Waste Summary

- **Recent Reports:**
  - Last generated reports
  - Scheduled reports
  - Favorite reports

**Dummy Data Needed:**
- All report data
- Charts and graphs data
- Summary statistics
- Historical report data

#### 14.2 Production Reports Page (`/dashboard/factory/reports/production`)
**Purpose:** Production-related reports

**Features:**
- Production Summary Report
- Production Efficiency Report
- Production by Product Report
- Production by Plant Report
- Production Timeline Report
- Work Order Status Report
- Production Order Status Report

**Dummy Data Needed:**
- Production data for all orders
- Efficiency metrics
- Product-wise production data
- Plant-wise production data

#### 14.3 Material Reports Page (`/dashboard/factory/reports/material`)
**Purpose:** Material-related reports

**Features:**
- Material Consumption Report
- Material Flow Report
- Stock Movement Report
- Batch Tracking Report
- Material Request Status Report
- Material Transfer Report
- Material Receiving Report

**Dummy Data Needed:**
- Material consumption data
- Stock movement history
- Batch tracking data
- Request/transfer/receiving data

#### 14.4 Quality Reports Page (`/dashboard/factory/reports/quality`)
**Purpose:** Quality-related reports

**Features:**
- Quality Summary Report
- Defect Analysis Report
- Quality Trends Report
- Inspection Reports
- Pass/Fail Rate Report
- Quality by Product Report
- Quality by Inspector Report

**Dummy Data Needed:**
- Quality inspection data
- Defect analysis data
- Quality trends
- Inspector performance data

#### 14.5 Waste Reports Page (`/dashboard/factory/reports/waste`)
**Purpose:** Waste-related reports

**Features:**
- Waste Summary Report
- Waste by Type Report
- Waste Trends Report
- Waste by Product Report
- Waste by Production Order Report
- Waste Disposal Report

**Dummy Data Needed:**
- Waste records data
- Waste type breakdown
- Waste trends
- Disposal data

#### 14.6 Warehouse Reports Page (`/dashboard/factory/reports/warehouse`)
**Purpose:** Warehouse-related reports

**Features:**
- Warehouse Utilization Report
- Capacity Reports
- Stock Reports
- Transfer Reports
- Zone Utilization Report
- Batch Location Report

**Dummy Data Needed:**
- Warehouse utilization data
- Capacity data
- Stock data
- Transfer history
- Zone data

---

## 🔲 Modals & Dialogs

### Warehouse Modals

1. **Create/Edit Warehouse Modal**
   - Form fields for all warehouse properties
   - Location selection
   - Manager assignment
   - Capacity settings
   - Validation

2. **Delete Warehouse Confirmation**
   - Warning message
   - Impact analysis
   - Confirmation

3. **Assign Manager Modal**
   - User selection
   - Effective date
   - Notes

4. **Capacity Alert Details Modal**
   - Alert information
   - Resolve option
   - History

### Zone Modals

1. **Create/Edit Zone Modal**
   - Zone properties
   - Capacity settings
   - Temperature/humidity
   - Validation

2. **Delete Zone Confirmation**
   - Warning
   - Stock check
   - Confirmation

### Material Request Modals

1. **Create Material Request Modal**
   - Quick create form
   - Item selection
   - Stock validation

2. **Approve/Reject Modal**
   - Approval comments
   - Confirmation

3. **Release Materials Modal**
   - Batch selection (FIFO)
   - Quantity validation
   - Transfer creation

4. **Stock Validation Modal**
   - Available stock display
   - Reservation status
   - Location details

### Transfer Modals

1. **Create Transfer Modal**
   - Quick transfer form
   - Item/batch selection
   - Validation

2. **Receive Transfer Modal**
   - Quantity verification
   - Batch creation
   - Stock update

### Receiving Modals

1. **Create Receiving Modal**
   - Quick receiving form
   - Item entry
   - Batch generation

2. **Quality Check Modal**
   - Quality criteria
   - Accept/Reject
   - Notes

3. **Accept Receiving Modal**
   - Batch creation confirmation
   - Stock update
   - Transaction creation

### Batch Modals

1. **Batch Details Modal**
   - Quick view
   - Stock locations
   - Consumption history

2. **Edit Batch Modal**
   - Update batch info
   - Quantity adjustments

### BOM Modals

1. **Create BOM Modal**
   - Quick BOM creation
   - Item selection
   - Quantity entry

2. **Clone BOM Modal**
   - Version selection
   - New version creation

3. **Activate BOM Modal**
   - Deactivate current version
   - Activate new version

### Work Order Modals

1. **Create Work Order Modal**
   - Quick creation
   - Material check
   - Scheduling

2. **Schedule Work Order Modal**
   - Calendar view
   - Conflict resolution
   - Timeline adjustment

3. **Start Work Order Modal**
   - Material issue confirmation
   - Status update

4. **Complete Work Order Modal**
   - Final quantity
   - Quality check
   - Waste recording

### Production Order Modals

1. **Create Production Order Modal**
   - Quick creation
   - Material issue
   - Start production

2. **Issue Materials Modal**
   - Batch selection (FIFO)
   - Quantity validation
   - Stock update

3. **Update Progress Modal**
   - Completed quantity
   - Quality status
   - Waste recording

4. **Complete Production Modal**
   - Final quantities
   - Quality check
   - Finished goods creation

### Quality Modals

1. **Create Inspection Modal**
   - Quick inspection
   - Criteria entry
   - Results

2. **Approve/Reject Modal**
   - Decision
   - Comments
   - Next steps

### Waste Modals

1. **Record Waste Modal**
   - Quick waste entry
   - Type selection
   - Quantity entry

### Common Modals

1. **Confirmation Modal**
   - Generic confirmation
   - Custom message
   - Actions

2. **Delete Confirmation Modal**
   - Warning message
   - Impact analysis
   - Confirmation

3. **Export Modal**
   - Format selection
   - Date range
   - Filters
   - Export options

4. **Filter Modal**
   - Advanced filters
   - Save filter presets
   - Apply filters

5. **Bulk Actions Modal**
   - Select items
   - Action selection
   - Confirmation

---

## 🧩 Components Library

### Warehouse Components

1. **WarehouseCard**
   - Warehouse summary card
   - Capacity indicator
   - Quick actions

2. **WarehouseStats**
   - Statistics display
   - Charts
   - Trends

3. **CapacityGauge**
   - Visual capacity indicator
   - Alert levels
   - Percentage display

4. **ZoneCard**
   - Zone summary
   - Capacity
   - Stock count

5. **CapacityAlertCard**
   - Alert display
   - Resolve action
   - Details

### Material Components

1. **MaterialRequestCard**
   - Request summary
   - Status badge
   - Quick actions

2. **MaterialRequestItems**
   - Items list
   - Stock validation
   - Batch selection

3. **TransferCard**
   - Transfer summary
   - Status
   - Progress

4. **BatchSelector**
   - FIFO batch selection
   - Quantity input
   - Stock validation

5. **StockValidator**
   - Stock availability check
   - Location display
   - Reservation status

### Production Components

1. **ProductionOrderCard**
   - Order summary
   - Progress indicator
   - Status

2. **WorkOrderCard**
   - Work order summary
   - Schedule
   - Status

3. **BOMViewer**
   - BOM display
   - Items list
   - Costing

4. **ProgressTracker**
   - Production progress
   - Timeline
   - Milestones

5. **MaterialIssueForm**
   - Batch selection
   - Quantity entry
   - Validation

### Quality Components

1. **QualityInspectionCard**
   - Inspection summary
   - Status
   - Results

2. **InspectionCriteria**
   - Criteria list
   - Results entry
   - Pass/Fail indicators

3. **QualityMetrics**
   - Metrics display
   - Charts
   - Trends

### Waste Components

1. **WasteRecordCard**
   - Waste summary
   - Type
   - Quantity

2. **WasteChart**
   - Waste visualization
   - Trends
   - Breakdown

### Common Components

1. **StatusBadge**
   - Status display
   - Color coding
   - Icons

2. **DataTable**
   - Sortable table
   - Filters
   - Pagination
   - Actions

3. **FilterBar**
   - Filter controls
   - Search
   - Quick filters

4. **ExportButton**
   - Export options
   - Format selection
   - Download

5. **DateRangePicker**
   - Date selection
   - Presets
   - Validation

6. **SearchInput**
   - Search functionality
   - Suggestions
   - Filters

7. **Pagination**
   - Page navigation
   - Items per page
   - Total count

8. **LoadingSpinner**
   - Loading states
   - Progress indication

9. **EmptyState**
   - No data states
   - Action prompts
   - Illustrations

10. **ErrorState**
    - Error display
    - Retry action
    - Help text

---

## 📊 Dummy Data Requirements

### Warehouse Data
- **10-15 Warehouses:**
  - Mix of STORAGE and DISPATCH types
  - Various locations
  - Different managers
  - Capacity levels (Normal, Warning, Critical, Full)
  - Status (Active, Inactive, Maintenance)

### Zone Data
- **5-8 Zones per Warehouse:**
  - Various zone types (RAW_MATERIALS, PACKAGING, FINISHED_GOODS, QUARANTINE, REJECTED, TEMPORARY)
  - Different capacity levels
  - Temperature/humidity data (where applicable)
  - Stock counts

### Plant Data
- **3-5 Plants:**
  - Various locations
  - Different managers
  - 3-5 production lines per plant
  - 5-10 machines per plant
  - Maintenance schedules

### Product Data
- **50-100 Products:**
  - Raw materials (30-40)
  - Components (20-30)
  - Finished goods (10-20)
  - Various categories
  - Units of measurement
  - Cost data

### Batch Data
- **50-100 Batches:**
  - Various products
  - Different warehouses/zones
  - Expiry dates (some expiring soon)
  - Quantities (Total, Available, Consumed)
  - Manufacturing dates
  - Status (Active, Consumed, Expired)

### Material Request Data
- **30-40 Material Requests:**
  - Various statuses (PENDING, APPROVED, REJECTED, RELEASED, COMPLETED)
  - Different requesters
  - Multiple plants/warehouses
  - 5-15 items per request
  - Priority levels

### Transfer Data
- **20-30 Transfers:**
  - Various statuses (PENDING, IN_TRANSIT, RECEIVED, COMPLETED)
  - Different warehouses
  - 3-10 items per transfer
  - Batch data

### Receiving Data
- **25-35 Receiving Records:**
  - Various suppliers
  - Different statuses (PENDING, RECEIVED, QUALITY_CHECK, ACCEPTED, REJECTED)
  - 5-20 items per receiving
  - Batch generation data

### BOM Data
- **15-20 BOMs:**
  - Various finished goods
  - Different versions
  - 5-15 items per BOM
  - Status (DRAFT, ACTIVE, OBSOLETE)
  - Cost data

### Work Order Data
- **30-40 Work Orders:**
  - Various statuses (DRAFT, SCHEDULED, IN_PROGRESS, COMPLETED, CANCELLED)
  - Different plants/lines
  - Date ranges
  - Priority levels
  - Material requirements

### Production Order Data
- **40-50 Production Orders:**
  - Various statuses (DRAFT, PLANNED, IN_PROGRESS, COMPLETED, CANCELLED)
  - Progress data (Planned vs Completed)
  - Material issue data
  - Quality data
  - Waste records

### Quality Inspection Data
- **30-40 Inspections:**
  - Various types (INCOMING, IN_PROCESS, FINAL)
  - Different statuses (PENDING, PASSED, FAILED, CONDITIONAL)
  - Inspector data
  - Criteria results

### Waste Data
- **20-30 Waste Records:**
  - Various waste types (SCRAP, DEFECT, SPOILAGE)
  - Production order links
  - Quantities
  - Waste percentages
  - Disposal data

### User Data
- **10-15 Users:**
  - Various roles (Admin, Manager, Warehouse Staff, Production Staff, Quality Inspector)
  - Different plants/warehouses
  - Permissions

### Location Data
- **5-10 Locations:**
  - Various addresses
  - Geographic data (if needed for maps)

### Supplier Data
- **10-15 Suppliers:**
  - Contact information
  - Product associations

### Cost Data
- **Production Costs:**
  - Material costs
  - Labor costs
  - Overhead costs
  - Cost per unit
  - Historical cost data

### Activity/History Data
- **Activity Logs:**
  - Status changes
  - Comments
  - Attachments
  - User actions
  - Timestamps

---

## 🔄 User Flows

### 1. Material Request Flow
1. User creates material request
2. System validates stock availability
3. Request submitted for approval
4. Manager approves/rejects
5. Warehouse staff releases materials
6. System selects batches (FIFO)
7. Materials transferred
8. Request completed

### 2. Material Transfer Flow
1. User creates transfer
2. System validates stock
3. Batches selected (FIFO)
4. Transfer created
5. Materials in transit
6. Receiving warehouse receives
7. Quantities verified
8. Stock updated
9. Transfer completed

### 3. Receiving Flow
1. User creates receiving record
2. Items entered
3. Batches generated
4. Quality check performed
5. Items accepted/rejected
6. Accepted items create batches
7. Stock transactions created
8. Stock updated

### 4. Production Order Flow
1. Work order created
2. Material request generated
3. Materials released
4. Production order created
5. Materials issued (FIFO)
6. Production started
7. Progress updated
8. Quality checks performed
9. Waste recorded
10. Finished goods created
11. Production completed

### 5. Work Order Flow
1. Work order created
2. BOM selected
3. Material requirements calculated
4. Material request created
5. Materials approved and released
6. Work order scheduled
7. Work order started
8. Production orders created
9. Work order completed

---

## 🚀 Implementation Phases

### Phase 1: Foundation ✅ (COMPLETE)
- ✅ Factory Dashboard (`/dashboard/factory`)
- ✅ Warehouse List Page (`/dashboard/factory/warehouses`)
- ✅ Warehouse Details Page (`/dashboard/factory/warehouses/[id]`)
- ✅ Warehouse Edit Page (`/dashboard/factory/warehouses/[id]/edit`)
- ✅ Warehouse Zones Page (`/dashboard/factory/warehouses/[id]/zones`)
- ✅ Warehouse Capacity Page (`/dashboard/factory/warehouses/[id]/capacity`)
- ✅ Zones List Page (`/dashboard/factory/zones`)
- ✅ Warehouse Modals (Create, Edit, Delete, Assign Manager)
- ✅ Zone Modals (Create, Edit, Delete)
- ✅ Dummy Data for Warehouses and Zones

### Phase 2: Material Management & Plants (Week 3-4) - IN PROGRESS
**Material Management (Partially Complete):**
- ✅ Material Request List Page
- ✅ Create Material Request Page
- ✅ Material Request Details Page
- ✅ Material Transfer List Page
- ✅ Create Material Transfer Page
- ✅ Material Transfer Details Page
- ✅ Material Receiving List Page
- ✅ Create Material Receiving Page
- ✅ Material Receiving Details Page
- ✅ Dummy Data for Material Requests, Transfers, and Receiving

**Remaining:**
- ⏳ Plants Module:
  - Plant List Page (`/dashboard/plants`)
  - Create Plant Page (`/dashboard/factory/plants/create`)
  - Plant Details Page (`/dashboard/factory/plants/[id]`)
  - Production Lines Page (`/dashboard/plants/lines`)
  - Machines Page (`/dashboard/plants/machines`)
- ⏳ Warehouse Stock Pages:
  - Stock Overview (`/dashboard/warehouse-stock`)
  - Stock by Warehouse (`/dashboard/warehouse-stock/warehouses`)
  - Stock by Zone (`/dashboard/warehouse-stock/zones`)
  - Stock Transactions (`/dashboard/warehouse-stock/transactions`)
  - Capacity Alerts (`/dashboard/warehouse-stock/alerts`)
- ⏳ Complete all modals and components
- ⏳ Enhanced dummy data

### Phase 3: Batches (Week 5-6)
- ⏳ Batch List Page (`/dashboard/batches`) with all status filters
- ⏳ Batch Details Page (`/dashboard/factory/batches/[id]`)
- ⏳ Expiring Batches Page (`/dashboard/batches/expiring`) with 7-day and 30-day filters
- ⏳ Batch Modals (View Details, Edit)
- ⏳ Dummy Data for Batches (50-100 batches with all statuses)
- ⏳ Testing

### Phase 4: BOM & Work Orders (Week 7-8)
**BOM Module:**
- ⏳ BOM List Page (`/dashboard/bom`) with status filters
- ⏳ Create BOM Page (`/dashboard/bom/create`)
- ⏳ BOM Details Page (`/dashboard/factory/bom/[id]`)
- ⏳ BOM Modals (Create, Edit, Clone, Activate/Deactivate)
- ⏳ Dummy Data for BOMs

**Work Orders Module:**
- ⏳ Work Order List Page (`/dashboard/work-orders`) with all status filters
- ⏳ Create Work Order Page (`/dashboard/work-orders/create`)
- ⏳ Work Order Details Page (`/dashboard/factory/work-orders/[id]`)
- ⏳ Work Order Schedule Page (`/dashboard/work-orders/schedule`) - Calendar/Gantt view
- ⏳ Work Order Modals (Create, Edit, Schedule, Start, Complete)
- ⏳ Dummy Data for Work Orders
- ⏳ Testing

### Phase 5: Production Orders (Week 9-10)
- ⏳ Production Order List Page (`/dashboard/production-orders`) with all status filters
- ⏳ Create Production Order Page (`/dashboard/production-orders/create`)
- ⏳ Production Order Details Page (`/dashboard/factory/production-orders/[id]`)
- ⏳ Material Issue functionality
- ⏳ Progress Tracking
- ⏳ Production Order Modals (Create, Edit, Start, Update Progress, Complete)
- ⏳ Dummy Data for Production Orders
- ⏳ Testing

### Phase 6: Quality & Waste (Week 11-12)
**Quality Control:**
- ⏳ Quality Inspection List Page (`/dashboard/quality`) with all type/status filters
- ⏳ Create Inspection Page (`/dashboard/quality/create`)
- ⏳ Inspection Details Page (`/dashboard/factory/quality/[id]`)
- ⏳ Quality Modals (Create, Edit, Approve/Reject)
- ⏳ Dummy Data for Quality Inspections

**Waste Management:**
- ⏳ Waste Records List Page (`/dashboard/factory/waste`) with type filters
- ⏳ Create Waste Record Page (`/dashboard/factory/waste/create`)
- ⏳ Waste Details Page (`/dashboard/factory/waste/[id]`)
- ⏳ Waste Modals (Create, Edit)
- ⏳ Dummy Data for Waste Records
- ⏳ Testing

### Phase 7: Costing & Reports (Week 13-14)
**Costing:**
- ⏳ Costing Dashboard (`/dashboard/factory/costing`)
- ⏳ Cost Reports Page (`/dashboard/factory/costing/reports`)
- ⏳ Costing Modals and Components
- ⏳ Dummy Data for Costing

**Factory Reports:**
- ⏳ Reports Dashboard (`/dashboard/factory/reports`)
- ⏳ Production Reports (`/dashboard/factory/reports/production`)
- ⏳ Material Reports (`/dashboard/factory/reports/material`)
- ⏳ Quality Reports (`/dashboard/factory/reports/quality`)
- ⏳ Waste Reports (`/dashboard/factory/reports/waste`)
- ⏳ Warehouse Reports (`/dashboard/factory/reports/warehouse`)
- ⏳ Export Functionality (PDF, Excel, CSV)
- ⏳ Dummy Data for all Reports
- ⏳ Testing

### Phase 8: Polish & Optimization (Week 15-16)
- ⏳ UI/UX improvements
- ⏳ Performance optimization
- ⏳ Advanced filtering and search
- ⏳ Real-time updates simulation
- ⏳ Notifications and alerts
- ⏳ Final testing
- ⏳ Documentation

---

## 🛠️ Technical Specifications

### Technology Stack
- **Framework:** Next.js 14+ (App Router)
- **UI Library:** React 18+
- **Styling:** Tailwind CSS
- **Components:** shadcn/ui
- **State Management:** React Query (TanStack Query)
- **Forms:** React Hook Form + Zod
- **Charts:** Recharts or Chart.js
- **Tables:** TanStack Table
- **Date Handling:** date-fns
- **Icons:** Lucide React

### File Structure
```
frontend/
├── app/
│   └── dashboard/
│       └── factory/
│           ├── page.tsx (Dashboard)
│           ├── warehouses/
│           ├── plants/
│           ├── material-requests/
│           ├── material-transfers/
│           ├── receiving/
│           ├── batches/
│           ├── bom/
│           ├── work-orders/
│           ├── production-orders/
│           ├── quality/
│           ├── waste/
│           ├── costing/
│           └── reports/
├── components/
│   └── factory/
│       ├── warehouses/
│       ├── plants/
│       ├── material-requests/
│       ├── material-transfers/
│       ├── receiving/
│       ├── batches/
│       ├── bom/
│       ├── work-orders/
│       ├── production-orders/
│       ├── quality/
│       ├── waste/
│       └── common/
├── lib/
│   ├── api/
│   │   └── factory/
│   ├── hooks/
│   │   └── factory/
│   └── utils/
│       └── factory/
└── data/
    └── dummy/
        └── factory/
```

### API Integration
- Use React Query for data fetching
- Create custom hooks for each module
- Handle loading, error, and success states
- Implement optimistic updates where applicable

### Dummy Data Strategy
- Create JSON files for each module
- Use Faker.js for generating realistic data
- Ensure data relationships are maintained
- Create seed scripts for easy data refresh

### Performance Considerations
- Implement pagination for large lists
- Use virtualization for long tables
- Lazy load components
- Optimize images and assets
- Implement caching strategies

### Accessibility
- ARIA labels
- Keyboard navigation
- Screen reader support
- Color contrast
- Focus management

### Responsive Design
- Mobile-first approach
- Breakpoints: sm, md, lg, xl, 2xl
- Touch-friendly interactions
- Responsive tables and charts

---

## ✅ Implementation Checklist

### Pages

#### Phase 1: Foundation ✅
- [x] Factory Dashboard (`/dashboard/factory`)
- [x] Warehouse List (`/dashboard/factory/warehouses`)
- [x] Warehouse Details (`/dashboard/factory/warehouses/[id]`)
- [x] Warehouse Edit (`/dashboard/factory/warehouses/[id]/edit`)
- [x] Warehouse Zones (`/dashboard/factory/warehouses/[id]/zones`)
- [x] Warehouse Capacity (`/dashboard/factory/warehouses/[id]/capacity`)
- [x] Zones List (`/dashboard/factory/zones`)

#### Phase 2: Material Management & Plants
- [x] Material Request List (`/dashboard/factory/material-requests`)
- [x] Create Material Request (`/dashboard/factory/material-requests/create`)
- [x] Material Request Details (`/dashboard/factory/material-requests/[id]`)
- [x] Material Transfer List (`/dashboard/factory/material-transfers`)
- [x] Create Material Transfer (`/dashboard/factory/material-transfers/create`)
- [x] Material Transfer Details (`/dashboard/factory/material-transfers/[id]`)
- [x] Material Receiving List (`/dashboard/factory/receiving`)
- [x] Create Material Receiving (`/dashboard/factory/receiving/create`)
- [x] Material Receiving Details (`/dashboard/factory/receiving/[id]`)
- [ ] Plant List (`/dashboard/plants`)
- [ ] Create Plant (`/dashboard/factory/plants/create`)
- [ ] Plant Details (`/dashboard/factory/plants/[id]`)
- [ ] Production Lines (`/dashboard/plants/lines`)
- [ ] Machines (`/dashboard/plants/machines`)
- [ ] Warehouse Stock Overview (`/dashboard/warehouse-stock`)
- [ ] Stock by Warehouse (`/dashboard/warehouse-stock/warehouses`)
- [ ] Stock by Zone (`/dashboard/warehouse-stock/zones`)
- [ ] Stock Transactions (`/dashboard/warehouse-stock/transactions`)
- [ ] Capacity Alerts (`/dashboard/warehouse-stock/alerts`)

#### Phase 3: Batches
- [ ] Batch List (`/dashboard/batches`)
- [ ] Batch Details (`/dashboard/factory/batches/[id]`)
- [ ] Expiring Batches (`/dashboard/batches/expiring`)

#### Phase 4: BOM & Work Orders
- [ ] BOM List (`/dashboard/bom`)
- [ ] Create BOM (`/dashboard/bom/create`)
- [ ] BOM Details (`/dashboard/factory/bom/[id]`)
- [ ] Work Order List (`/dashboard/work-orders`)
- [ ] Create Work Order (`/dashboard/work-orders/create`)
- [ ] Work Order Details (`/dashboard/factory/work-orders/[id]`)
- [ ] Work Order Schedule (`/dashboard/work-orders/schedule`)

#### Phase 5: Production Orders
- [ ] Production Order List (`/dashboard/production-orders`)
- [ ] Create Production Order (`/dashboard/production-orders/create`)
- [ ] Production Order Details (`/dashboard/factory/production-orders/[id]`)

#### Phase 6: Quality & Waste
- [ ] Quality Inspection List (`/dashboard/quality`)
- [ ] Create Inspection (`/dashboard/quality/create`)
- [ ] Inspection Details (`/dashboard/factory/quality/[id]`)
- [ ] Waste Records List (`/dashboard/factory/waste`)
- [ ] Create Waste Record (`/dashboard/factory/waste/create`)
- [ ] Waste Details (`/dashboard/factory/waste/[id]`)

#### Phase 7: Costing & Reports
- [ ] Costing Dashboard (`/dashboard/factory/costing`)
- [ ] Cost Reports (`/dashboard/factory/costing/reports`)
- [ ] Reports Dashboard (`/dashboard/factory/reports`)
- [ ] Production Reports (`/dashboard/factory/reports/production`)
- [ ] Material Reports (`/dashboard/factory/reports/material`)
- [ ] Quality Reports (`/dashboard/factory/reports/quality`)
- [ ] Waste Reports (`/dashboard/factory/reports/waste`)
- [ ] Warehouse Reports (`/dashboard/factory/reports/warehouse`)

### Modals
- [ ] All warehouse modals
- [ ] All zone modals
- [ ] All material request modals
- [ ] All transfer modals
- [ ] All receiving modals
- [ ] All batch modals
- [ ] All BOM modals
- [ ] All work order modals
- [ ] All production order modals
- [ ] All quality modals
- [ ] All waste modals
- [ ] All common modals

### Components
- [ ] All warehouse components
- [ ] All material components
- [ ] All production components
- [ ] All quality components
- [ ] All waste components
- [ ] All common components

### Dummy Data
- [ ] Warehouse data
- [ ] Zone data
- [ ] Plant data
- [ ] Product data
- [ ] Batch data
- [ ] Material request data
- [ ] Transfer data
- [ ] Receiving data
- [ ] BOM data
- [ ] Work order data
- [ ] Production order data
- [ ] Quality data
- [ ] Waste data
- [ ] Cost data
- [ ] User data
- [ ] Activity data

### Features
- [ ] Search and filters
- [ ] Sorting
- [ ] Pagination
- [ ] Export (PDF, Excel, CSV)
- [ ] Print functionality
- [ ] Real-time updates
- [ ] Notifications
- [ ] Alerts
- [ ] Charts and graphs
- [ ] Reports
- [ ] Bulk actions
- [ ] Approval workflows
- [ ] FIFO batch selection
- [ ] Stock validation
- [ ] Capacity monitoring
- [ ] Quality tracking
- [ ] Waste tracking
- [ ] Costing calculations

---

## 📝 Notes

1. **Dummy Data Priority:** Start with core data (warehouses, products, users) and build relationships
2. **Component Reusability:** Create reusable components to avoid duplication
3. **Consistent UI:** Follow design system and maintain consistency (light theme with green accents)
4. **Error Handling:** Implement proper error handling and user feedback
5. **Loading States:** Show loading indicators for better UX (simulate API delays)
6. **Empty States:** Design helpful empty states with action prompts
7. **Validation:** Implement client-side validation (react-hook-form + zod)
8. **Sidebar Navigation:** All pages must be accessible from sidebar - ensure every route in sidebar is implemented
9. **Status Filters:** All status/type filters in sidebar must work correctly with dummy data
10. **Testing:** Test all user flows and edge cases with dummy data
11. **Documentation:** Document components and data structures
12. **Performance:** Optimize for frontend-only (no backend dependency)
13. **Data Relationships:** Maintain all relationships in dummy data (warehouses→zones→batches→products, etc.)
14. **Simulated Operations:** All CRUD operations should update local state and dummy data, not require backend

---

## 🗺️ Sidebar Navigation Structure

The sidebar navigation has been updated to include all pages. Ensure every page listed in the sidebar is implemented:

### Overview
- Dashboard (`/dashboard`)
- Factory Dashboard (`/dashboard/factory`) ✅

### Warehouse Management
- Warehouses (with submenu: All, Storage, Dispatch) ✅
- Zones ✅
- Warehouse Stock (with submenu: Overview, By Warehouse, By Zone, Transactions, Alerts)
- Batches (with submenu: All, Active, Expiring, Expiring 7 Days, Expiring 30 Days, Expired, Quarantine)

### Material Management
- Material Requests (with submenu: All, Create, Drafts, Pending, Approved, Rejected, Released, Completed) ✅
- Material Transfers (with submenu: All, Create, Pending, In Transit, Received, Completed, Cancelled) ✅
- Material Receiving (with submenu: All, Create, Pending, Received, Quality Check, Accepted, Rejected) ✅

### Production
- Production Orders (with submenu: All, Create, Drafts, Planned, In Progress, Completed, Cancelled)
- Plants (with submenu: All, Create, Production Lines, Machines)
- Work Orders (with submenu: All, Create, Drafts, Scheduled, Schedule, In Progress, Completed, Cancelled)
- BOM (with submenu: All, Create, Drafts, Active, Obsolete)

### Quality & Control
- Quality Control (with submenu: Inspections, Create, Pending, Passed, Failed, Conditional, Incoming, In-Process, Final)
- Waste Management (with submenu: All Records, Record Waste, By Type)

### Costing & Reports
- Costing (with submenu: Cost Dashboard, Cost Reports)
- Factory Reports (with submenu: Reports Dashboard, Production Reports, Material Reports, Quality Reports, Waste Reports, Warehouse Reports)

### Master Data
- Products (existing)
- Locations (existing)
- Suppliers (with submenu: Supplier List, Add Supplier, Supplier Ledger)

### System
- Audit Logs (existing)
- Users (with submenu: All Users, Create User)
- Settings (existing)

---

**This plan provides a complete roadmap for implementing the factory management frontend with dummy data. Each phase builds upon the previous one, ensuring a systematic and thorough implementation. All pages must be accessible from the sidebar navigation.**

