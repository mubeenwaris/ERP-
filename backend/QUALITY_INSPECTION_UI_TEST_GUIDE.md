# Quality Inspection - Manual UI Test Guide

## 🎯 Test Objective
Test the complete flow of creating a Quality Inspection for a Factory Receiving item, ensuring the backend correctly handles Prisma relations and creates the inspection record.

---

## ✅ Prerequisites

Before starting the test, ensure you have:

1. **Backend Running**: `http://localhost:5000`
2. **Frontend Running**: `http://localhost:3000`
3. **User Logged In**: Admin or Staff role with proper permissions
4. **Factory Receiving Record**: At least one receiving record with status `PENDING` or `INSPECTING`
5. **Receiving Item**: The receiving must have at least one item

---

## 📋 Step-by-Step Test Procedure

### **Step 1: Navigate to Factory Receiving**

1. Open your browser and go to: `http://localhost:3000`
2. Log in with Admin/Staff credentials
3. Navigate to: **Factory Management** → **Material Receiving** (or `/dashboard/factory/receiving`)
4. Verify you can see the list of receiving records

**✅ Expected Result**: 
- Receiving list page loads successfully
- You can see receiving records in the table

---

### **Step 2: Find a Receiving Record to Inspect**

1. Look for a receiving record with status:
   - `PENDING` (can be marked as received first)
   - `INSPECTING` (already marked as received)
2. Click on the **receiving number** or **action button** to open the detail page
3. Verify the receiving detail page loads

**✅ Expected Result**: 
- Receiving detail page opens
- You can see receiving information, items, and status

---

### **Step 3: Mark as Received (if needed)**

**Only if the receiving status is `PENDING`:**

1. On the receiving detail page, look for the **"Mark as Received"** button
2. Click **"Mark as Received"**
3. Wait for success notification
4. Verify status changes to `INSPECTING` (displayed as "Received")

**✅ Expected Result**: 
- Success toast notification appears
- Status badge updates to "Received" (INSPECTING)
- "Start Quality Check" button becomes visible

---

### **Step 4: Start Quality Check**

1. On the receiving detail page, look for the **"Start Quality Check"** button
2. Click **"Start Quality Check"**
3. Verify you are navigated to the **"Quality Check"** tab

**✅ Expected Result**: 
- Page navigates to the Quality Check tab
- Quality Check form is visible
- You can see the receiving items listed

---

### **Step 5: Fill Quality Inspection Form**

For each receiving item, fill in the quality inspection details:

1. **Select Receiving Item**: Choose the item you want to inspect (if multiple items)
2. **Inspection Type**: Select `VISUAL` (default)
3. **Quality Status**: 
   - Select `PASSED` for approved items
   - Select `FAILED` for rejected items
   - Select `CONDITIONAL` for items requiring attention
4. **Results**: Enter inspection results (e.g., "All items meet quality standards")
5. **Notes** (optional): Add any additional notes
6. **Observations** (optional): Add detailed observations

**Example Form Data**:
```json
{
  "receivingItemId": "e3bbd6c9-9102-4284-a5b9-3b55b3d831bc",
  "inspectionType": "VISUAL",
  "qualityStatus": "PASSED",
  "results": "All items meet quality standards",
  "notes": "No defects found",
  "observations": ["Item 1: Good condition", "Item 2: Good condition"]
}
```

**✅ Expected Result**: 
- Form fields are editable
- Validation works (required fields are marked)
- Dropdowns show correct options

---

### **Step 6: Submit Quality Inspection**

1. Review all entered data
2. Click **"Submit"** or **"Create Quality Inspection"** button
3. Wait for the API response

**✅ Expected Result**: 
- Loading indicator appears
- Success toast notification: "Quality inspection created successfully"
- Form may reset or show success message
- Inspection record is created in the database

---

### **Step 7: Verify Inspection Creation**

1. **Check Backend Logs**:
   ```bash
   docker-compose logs --tail=50 backend | Select-String -Pattern "QualityInspection"
   ```
   - Look for `[QualityInspection]` console logs
   - Verify no Prisma errors
   - Check that relation syntax is used correctly

2. **Check UI Updates**:
   - Quality inspection should appear in the Quality Check tab
   - Receiving item should show inspection status
   - Status badge should reflect the inspection result

3. **Verify Database** (optional):
   - Check `quality_inspections` table
   - Verify `factory_receiving_item_id` is correctly linked
   - Verify `inspected_by_id` is set

**✅ Expected Result**: 
- No errors in backend logs
- Inspection record visible in UI
- Database record created correctly

---

## 🔍 What to Check in Backend Logs

After submitting the quality inspection, check the backend logs for:

### **✅ Success Indicators**:
```
[QualityInspection] Final data object keys: [ 'factoryReceivingItem', 'inspectionType', 'qualityStatus', ... ]
[QualityInspection] factoryReceivingItem: { "connect": { "id": "..." } }
[QualityInspection] inspectedBy: { "connect": { "id": "..." } }
```

### **❌ Error Indicators**:
```
Invalid prisma.qualityInspection.create() invocation
Argument factoryReceivingItem is missing
receivingItemId: "..."  // Should NOT appear in data
inspectedById: "..."    // Should NOT appear in data
```

---

## 🐛 Troubleshooting

### **Error: "Argument factoryReceivingItem is missing"**

**Possible Causes**:
1. Backend code not updated (rebuild required)
2. Prisma client not regenerated
3. Data object still includes `receivingItemId` directly

**Solutions**:
1. Rebuild backend: `docker-compose build --no-cache backend`
2. Restart backend: `docker-compose restart backend`
3. Check backend logs for `[QualityInspection]` console logs
4. Verify the data object doesn't include `receivingItemId` or `inspectedById`

### **Error: "500 Internal Server Error"**

**Check**:
1. Backend logs for detailed error message
2. Network tab in browser DevTools for request/response
3. Verify receiving item exists
4. Verify user has proper permissions

### **Error: "Quality inspection already exists"**

**Cause**: Duplicate prevention is working correctly

**Solution**: 
- Each receiving item can only have one inspection
- Check existing inspections before creating new ones

---

## 📊 Test Scenarios

### **Scenario 1: Single Item Inspection (PASSED)**
- Create inspection with status `PASSED`
- Verify success
- Check inspection appears in UI

### **Scenario 2: Single Item Inspection (FAILED)**
- Create inspection with status `FAILED`
- Verify success
- Verify item is marked as rejected

### **Scenario 3: Multiple Items Inspection**
- Create inspections for multiple items
- Verify each inspection is independent
- Check all inspections appear correctly

### **Scenario 4: Inspection with Notes and Observations**
- Create inspection with detailed notes
- Add multiple observations
- Verify all data is saved correctly

---

## ✅ Success Criteria

The test is successful if:

1. ✅ Quality inspection form loads correctly
2. ✅ Form validation works (required fields)
3. ✅ Submission succeeds without errors
4. ✅ Success notification appears
5. ✅ Backend logs show correct data structure (no `receivingItemId` or `inspectedById` in data)
6. ✅ Inspection record is created in database
7. ✅ Inspection appears in UI
8. ✅ No Prisma errors in backend logs

---

## 🔗 Related Endpoints

- **POST** `/api/factory-receiving/{id}/quality-inspection`
- **Swagger Docs**: `http://localhost:5000/api/docs`
- **Frontend Route**: `/dashboard/factory/receiving/{id}`

---

## 📝 Notes

- The `receivingItemId` and `inspectedById` should **NEVER** appear directly in the Prisma data object
- Only relation syntax should be used: `factoryReceivingItem: { connect: { id: ... } }`
- The backend includes validation to prevent invalid fields
- Console logs are added for debugging (check backend logs)

---

## 🎯 Quick Test Checklist

- [ ] Navigate to Factory Receiving page
- [ ] Open a receiving detail page
- [ ] Mark as Received (if needed)
- [ ] Click "Start Quality Check"
- [ ] Fill quality inspection form
- [ ] Submit inspection
- [ ] Verify success notification
- [ ] Check backend logs for correct data structure
- [ ] Verify inspection appears in UI
- [ ] Check database record (optional)

---

**Last Updated**: 2026-01-22
**Tested By**: [Your Name]
**Status**: Ready for Testing

