# 📍 Plant Module Testing Locations Guide

This guide shows you **exactly where** to perform the tests mentioned in `PHASE2_FRONTEND_TESTING_GUIDE.md` for Production Lines and Machines.

---

## ✅ **MODULE 7: Production Lines Testing**

### **Test 7.1: Create Production Line**

**📍 Location:** Plant Details Page

**How to Access:**
1. Navigate to **Dashboard → Plants** (`/dashboard/plants`)
2. Click on any plant card (e.g., "HELO", "Test Plant Swagger", etc.)
3. This opens the **Plant Details Page** (`/dashboard/factory/plants/[id]`)
4. Click on the **"Production Lines"** tab
5. Click the **"+ Add Production Line"** button (top right of the Production Lines section)

**What You'll See:**
- A modal dialog will open (`CreateProductionLineModal`)
- Fill in the form:
  - **Plant:** Pre-filled with the current plant (cannot change)
  - **Name:** `Line A`
  - **Code:** `LINE-A-001`
  - **Status:** Select from dropdown
  - **Type:** Select from dropdown
  - Other required fields
- Click **"Save"**

**✅ Expected Result:** 
- Success message appears
- Production line appears in the table below
- Line count in the tab updates

---

### **Test 7.2: View Production Lines**

**📍 Location 1:** Plant Details Page (Filtered by Plant)
- Same as above: **Plant Details → Production Lines Tab**
- Shows only production lines for that specific plant

**📍 Location 2:** All Production Lines List Page
- Navigate to **Dashboard → Plants → Production Lines** (`/dashboard/plants/lines`)
- Shows **all production lines** across all plants
- Can filter by:
  - **Plant** (dropdown)
  - **Status** (dropdown)
  - **Search** (by name or code)

**What You'll See:**
- Table with columns: Name, Code, Status, Capacity, Utilization, Active WO, Actions
- Filters at the top
- Refresh button
- Pagination if there are many lines

---

## ✅ **MODULE 8: Machines Testing**

### **Test 8.1: Create Machine**

**📍 Location:** Plant Details Page

**How to Access:**
1. Navigate to **Dashboard → Plants** (`/dashboard/plants`)
2. Click on any plant card
3. This opens the **Plant Details Page** (`/dashboard/factory/plants/[id]`)
4. Click on the **"Machines"** tab
5. Click the **"+ Add Machine"** button (top right of the Machines section)

**What You'll See:**
- A modal dialog will open (`CreateMachineModal`)
- Fill in the form:
  - **Production Line:** Select from dropdown (must have at least one production line created first - see Test 7.1)
  - **Name:** `Machine 1`
  - **Code:** `MACH-001`
  - **Status:** `OPERATIONAL`
  - **Type:** Select from dropdown
  - Other required fields
- Click **"Save"**

**✅ Expected Result:**
- Success message appears
- Machine appears in the table below
- Machine count in the tab updates

**⚠️ Prerequisite:** 
- You must have created at least one Production Line for this plant first (Test 7.1)
- Otherwise, the Production Line dropdown will be empty

---

### **Test 8.2: Update Machine Status**

**📍 Location 1:** Plant Details Page (Filtered by Plant)
- Same as above: **Plant Details → Machines Tab**
- Find the machine in the table
- Click the **Edit** button (pencil icon) or status dropdown
- Update status to `MAINTENANCE`
- Click **"Save"**

**📍 Location 2:** All Machines List Page
- Navigate to **Dashboard → Plants → Machines** (`/dashboard/plants/machines`)
- Shows **all machines** across all plants
- Can filter by:
  - **Plant** (dropdown)
  - **Status** (dropdown)
  - **Type** (dropdown)
  - **Search** (by name or code)
- Click **Edit** on any machine to update status

**✅ Expected Result:**
- Status badge updates to show new status (e.g., yellow badge for MAINTENANCE)
- Success message appears

---

## 🗺️ **Navigation Summary**

### **Main Entry Points:**

1. **Plants List:**
   - Route: `/dashboard/plants`
   - Access: **Dashboard → Plants → All Plants** (in sidebar)
   - Shows all plants in grid/table view

2. **Plant Details:**
   - Route: `/dashboard/factory/plants/[id]`
   - Access: Click any plant card from Plants List
   - Contains tabs: Overview, Production Lines, Machines, Settings
   - **This is where you CREATE Production Lines and Machines**

3. **All Production Lines:**
   - Route: `/dashboard/plants/lines`
   - Access: **Dashboard → Plants → Production Lines** (in sidebar)
   - Shows all production lines across all plants

4. **All Machines:**
   - Route: `/dashboard/plants/machines`
   - Access: **Dashboard → Plants → Machines** (in sidebar)
   - Shows all machines across all plants

---

## 📋 **Quick Test Checklist**

### **Prerequisites:**
- ✅ At least one Plant exists (you have 3: HELO, test the wh..., Test Plant Swagger)
- ✅ You're logged in as Admin

### **Test 7.1 - Create Production Line:**
- [ ] Go to Plant Details page
- [ ] Click "Production Lines" tab
- [ ] Click "+ Add Production Line"
- [ ] Fill form and save
- [ ] Verify line appears in table

### **Test 7.2 - View Production Lines:**
- [ ] Check Production Lines tab in Plant Details
- [ ] Go to `/dashboard/plants/lines`
- [ ] Verify filters work
- [ ] Verify search works

### **Test 8.1 - Create Machine:**
- [ ] Go to Plant Details page (same plant as Test 7.1)
- [ ] Click "Machines" tab
- [ ] Click "+ Add Machine"
- [ ] Select Production Line (from Test 7.1)
- [ ] Fill form and save
- [ ] Verify machine appears in table

### **Test 8.2 - Update Machine Status:**
- [ ] Find machine in table
- [ ] Click Edit button
- [ ] Change status to MAINTENANCE
- [ ] Verify status badge updates

---

## 🎯 **Key Points to Remember**

1. **Creation happens from Plant Details page**, not from list pages
2. **Production Lines must be created before Machines** (machines need a production line)
3. **List pages** (`/dashboard/plants/lines` and `/dashboard/plants/machines`) are for viewing/filtering all items
4. **Plant Details page** is for managing items specific to that plant

---

## 🔗 **Direct Links (when logged in)**

- Plants List: `http://localhost:3000/dashboard/plants`
- Production Lines List: `http://localhost:3000/dashboard/plants/lines`
- Machines List: `http://localhost:3000/dashboard/plants/machines`
- Plant Details: `http://localhost:3000/dashboard/factory/plants/[PLANT_ID]` (replace [PLANT_ID] with actual ID)

---

**Happy Testing! 🚀**

