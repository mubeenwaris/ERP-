# Warehouse-to-Warehouse Transfer - Complete UI Test Guide

## **Prerequisites**

Before starting, ensure you have:
1. ✅ At least 2 active warehouses in the system
2. ✅ At least 1 product with stock in one of the warehouses
3. ✅ Admin or Staff user logged in
4. ✅ Backend running on `http://localhost:5000`
5. ✅ Frontend running on `http://localhost:3000`

---

## **Step 1: Check Stock Availability**

### **Option A: Using the Diagnostic API (Recommended)**

1. **Open browser and navigate to:**
   ```
   http://localhost:5000/api/material-transfers/diagnostics/products-with-stock
   ```

2. **Find a product with stock:**
   - Look for products with `"hasStock": true`
   - Note the `productId` and `productName`
   - Check which warehouses have stock (`warehouses` array)
   - Note the `warehouseId` and `warehouseName` for source warehouse
   - Note available quantity (`availableQuantity`)

3. **Example Response:**
   ```json
   {
     "summary": {
       "totalProducts": 10,
       "productsWithStock": 3
     },
     "products": [
       {
         "product": {
           "id": "16ed2c54-39ba-45c3-b4ff-193de809cd21",
           "name": "finish product",
           "sku": "FP-001"
         },
         "totalStock": 85,
         "hasStock": true,
         "warehouses": [
           {
             "warehouse": {
               "id": "be65fcc9-6138-4acc-aaae-be8e89bbe17e",
               "name": "wood main warehouse hel",
               "code": "WH-001"
             },
             "availableQuantity": 85,
             "hasStock": true
           }
         ]
       }
     ]
   }
   ```

4. **Record these values:**
   - **Source Warehouse ID:** `be65fcc9-6138-4acc-aaae-be8e89bbe17e`
   - **Source Warehouse Name:** `wood main warehouse hel`
   - **Product ID:** `16ed2c54-39ba-45c3-b4ff-193de809cd21`
   - **Product Name:** `finish product`
   - **Available Quantity:** `85`

### **Option B: Using Batches Page**

1. **Navigate to:** `http://localhost:3000/dashboard/batches`
2. **Find a batch with stock:**
   - Look for batches with green "Available" quantity > 0
   - Note the product name and warehouse name
   - Note the available quantity
3. **Click on the batch** to see details
4. **Record:**
   - Product ID (from URL or details)
   - Warehouse ID (from details)
   - Available quantity

---

## **Step 2: Get Destination Warehouse**

1. **Navigate to:** `http://localhost:3000/dashboard/warehouse-stock/warehouses`
2. **Find a different warehouse** (not the source warehouse)
3. **Click on the warehouse** to view details
4. **Note the warehouse ID** from the URL or details
5. **Example:**
   - **Destination Warehouse ID:** `5a227337-d8c2-45b0-8400-f49d4458edfe`
   - **Destination Warehouse Name:** `ware-house-plastics`

---

## **Step 3: Create Material Transfer**

### **Navigate to Create Page**

1. **Go to:** `http://localhost:3000/dashboard/factory/material-transfers`
2. **Click the "Create Transfer" button** (usually green button in top-right)

### **Fill in Transfer Details**

1. **Title:** 
   ```
   Test Transfer - Warehouse to Warehouse
   ```

2. **Description:**
   ```
   Testing warehouse-to-warehouse transfer flow
   ```

3. **Transfer Type:**
   - Select: `WAREHOUSE_TO_WAREHOUSE`

4. **Priority:**
   - Select: `MEDIUM` (or any priority)

5. **Scheduled Date:**
   - Click date picker
   - Select today's date or future date

6. **Source Location:**
   - **Location Type:** Select `WAREHOUSE`
   - **Warehouse:** Select the source warehouse (e.g., "wood main warehouse hel")
   - **Verify:** The warehouse ID matches your recorded source warehouse ID

7. **Destination Location:**
   - **Location Type:** Select `WAREHOUSE`
   - **Warehouse:** Select the destination warehouse (e.g., "ware-house-plastics")
   - **Verify:** This is a different warehouse from source

### **Add Transfer Items**

1. **Click "Add Item" button**

2. **Select Product:**
   - Click the product dropdown
   - Search for or select the product you found in Step 1 (e.g., "finish product")
   - **Verify:** The product ID matches your recorded product ID

3. **Enter Quantity:**
   - Enter a quantity **LESS than available stock**
   - **Example:** If available stock is 85, enter `10` or `20`
   - **Important:** Do NOT enter more than available stock

4. **Specifications (Optional):**
   - Leave blank or add any notes

5. **Click "Add" or "Save"** to add the item to the list

6. **Verify Item Added:**
   - The item should appear in the items table
   - Check quantity is correct

### **Submit Transfer**

1. **Review all fields:**
   - ✅ Title filled
   - ✅ Description filled
   - ✅ Transfer Type: WAREHOUSE_TO_WAREHOUSE
   - ✅ Priority selected
   - ✅ Scheduled Date selected
   - ✅ Source Warehouse selected
   - ✅ Destination Warehouse selected
   - ✅ At least 1 item added with valid quantity

2. **Click "Create Transfer" button**

3. **Expected Result:**
   - ✅ Success message: "Transfer created successfully"
   - ✅ Redirected to transfer list page
   - ✅ New transfer appears in the list with status "PENDING"

---

## **Step 4: Approve Transfer**

1. **Navigate to Transfer List:**
   - Go to: `http://localhost:3000/dashboard/factory/material-transfers`
   - Find your newly created transfer
   - **Status should be:** `PENDING`

2. **Click on the transfer** to open details page

3. **Verify Transfer Details:**
   - ✅ Transfer Number displayed (e.g., "MT-202601-0001")
   - ✅ Source: "wood main warehouse hel" (or your source warehouse)
   - ✅ Destination: "ware-house-plastics" (or your destination warehouse)
   - ✅ Status: "PENDING"
   - ✅ Items table shows correct product and quantity

4. **Click "Approve" button**

5. **Approve Dialog:**
   - **Comments (Optional):** Enter "Approved for transfer"
   - **Click "Approve Transfer"**

6. **Expected Result:**
   - ✅ Success message: "Transfer approved successfully"
   - ✅ Status changes to `APPROVED`
   - ✅ "Approve" button disappears
   - ✅ "Start Transfer" button appears
   - ✅ "Cancel" button still available

---

## **Step 5: Start Transfer (Deduct from Source)**

1. **On the transfer details page:**
   - **Status should be:** `APPROVED`

2. **Click "Start Transfer" button**

3. **Start Transfer Dialog:**
   - **Transporter Name:** Enter "Test Transporter"
   - **Vehicle Number:** Enter "ABC-123"
   - **Transport Details:** Enter "Starting transfer from source warehouse"
   - **Click "Start Transfer"**

4. **Expected Result:**
   - ✅ Success message: "Transfer started successfully"
   - ✅ Status changes to `IN_TRANSIT`
   - ✅ "Start Transfer" button disappears
   - ✅ "Receive Transfer" button appears
   - ✅ "Cancel" button still available

5. **Verify Stock Deducted from Source:**
   - **Navigate to:** `http://localhost:3000/dashboard/batches`
   - **Filter by:** Source warehouse (e.g., "wood main warehouse hel")
   - **Find the batch** for your product
   - **Verify:** Available quantity decreased by transfer quantity
   - **Example:** If you transferred 10, and original was 85, new available should be 75

---

## **Step 6: Receive Transfer (Add to Destination)**

1. **Navigate back to transfer details page:**
   - Go to: `http://localhost:3000/dashboard/factory/material-transfers`
   - Click on your transfer
   - **Status should be:** `IN_TRANSIT`

2. **Click "Receive Transfer" button**

3. **Receive Transfer Dialog:**
   - For each item in the table:
     - **Actual Quantity:** Enter the quantity received (usually same as requested, e.g., `10`)
     - **Damaged Quantity:** Enter `0` (or leave blank)
     - **Receiving Notes:** Enter "Received in good condition"
   - **Click "Receive Transfer"**

4. **Expected Result:**
   - ✅ Success message: "Transfer received successfully"
   - ✅ Status changes to `RECEIVED`
   - ✅ "Receive Transfer" button disappears
   - ✅ Shows "Transfer completed" message
   - ✅ No action buttons available (transfer is complete)

5. **Verify Stock Added to Destination:**
   - **Navigate to:** `http://localhost:3000/dashboard/batches`
   - **Filter by:** Destination warehouse (e.g., "ware-house-plastics")
   - **Find the batch** for your product
   - **Verify:** 
     - ✅ New batch created OR existing batch updated
     - ✅ Available quantity increased by received quantity
     - ✅ Batch number matches source batch (if preserved)
     - **Example:** If you received 10, destination should have +10 available

---

## **Step 7: Verify Complete Flow**

### **Check Transfer Details**

1. **Navigate to transfer details page**
2. **Verify all sections:**

   **Header:**
   - ✅ Transfer Number displayed
   - ✅ Source → Destination displayed correctly
   - ✅ Status: `RECEIVED`

   **Transfer Information:**
   - ✅ Transfer Type: `WAREHOUSE_TO_WAREHOUSE`
   - ✅ Priority: `MEDIUM` (or your selected priority)
   - ✅ Scheduled Date: Correct date
   - ✅ Status: `RECEIVED`
   - ✅ Created By: Your user name
   - ✅ Approved By: Your user name (if you approved)
   - ✅ Received By: Your user name

   **Items Table:**
   - ✅ Product name displayed
   - ✅ Requested Quantity: `10` (or your quantity)
   - ✅ Actual Quantity: `10` (or your received quantity)
   - ✅ Damaged Quantity: `0`
   - ✅ Status: Shows received status

### **Check Source Warehouse Stock**

1. **Navigate to:** `http://localhost:3000/dashboard/warehouse-stock/warehouses`
2. **Click on source warehouse**
3. **Find your product in stock list**
4. **Verify:**
   - ✅ Quantity decreased by transfer amount
   - ✅ Available quantity decreased

### **Check Destination Warehouse Stock**

1. **Navigate to:** `http://localhost:3000/dashboard/warehouse-stock/warehouses`
2. **Click on destination warehouse**
3. **Find your product in stock list**
4. **Verify:**
   - ✅ Quantity increased by received amount
   - ✅ Available quantity increased

### **Check Batches**

1. **Navigate to:** `http://localhost:3000/dashboard/batches`
2. **Filter by source warehouse:**
   - ✅ Batch shows reduced available quantity
   - ✅ Consumed quantity increased
3. **Filter by destination warehouse:**
   - ✅ Batch exists (new or updated)
   - ✅ Available quantity matches received amount
   - ✅ Batch number preserved (if applicable)

---

## **Success Criteria Checklist**

✅ **Transfer Created:**
- [ ] Transfer appears in list with status PENDING
- [ ] All details correct (source, destination, items)

✅ **Transfer Approved:**
- [ ] Status changed to APPROVED
- [ ] Approve button replaced with Start Transfer button

✅ **Transfer Started:**
- [ ] Status changed to IN_TRANSIT
- [ ] Stock deducted from source warehouse batches
- [ ] Source batch available quantity decreased

✅ **Transfer Received:**
- [ ] Status changed to RECEIVED
- [ ] Stock added to destination warehouse batches
- [ ] Destination batch available quantity increased
- [ ] Batch information preserved (batchNumber, expiryDate)

✅ **Final Verification:**
- [ ] Source warehouse stock decreased
- [ ] Destination warehouse stock increased
- [ ] Total stock in system unchanged (conservation)
- [ ] Transfer shows complete status

---

## **Troubleshooting**

### **Issue: "Insufficient stock" when starting transfer**

**Solution:**
1. Check stock availability using diagnostic API
2. Ensure quantity entered is less than available stock
3. Verify source warehouse has active, non-expired batches
4. Check if batches exist (system will auto-create from orphan stock)

### **Issue: Transfer not appearing in list**

**Solution:**
1. Refresh the page
2. Check browser console for errors
3. Verify backend is running
4. Check network tab for API errors

### **Issue: Stock not deducted/added**

**Solution:**
1. Check backend logs for errors
2. Verify batches exist in database
3. Check StockLedger entries for transfer
4. Ensure transfer status is correct (IN_TRANSIT for deduction, RECEIVED for addition)

### **Issue: Batch not preserved in destination**

**Solution:**
1. Verify source batch has batchNumber
2. Check StockLedger entries have batchId
3. Verify destination warehouse batch creation logic
4. Check backend logs for batch creation messages

---

## **Quick Test Summary**

**Minimum Test (5 minutes):**
1. Check stock → Create transfer (quantity: 1) → Approve → Start → Receive
2. Verify stock moved from source to destination

**Full Test (15 minutes):**
1. Follow all steps above
2. Verify all status transitions
3. Check stock in both warehouses
4. Verify batch preservation
5. Check transfer history

---

## **Expected Timeline**

- **Step 1 (Check Stock):** 1-2 minutes
- **Step 2 (Get Destination):** 1 minute
- **Step 3 (Create Transfer):** 2-3 minutes
- **Step 4 (Approve):** 1 minute
- **Step 5 (Start):** 1-2 minutes
- **Step 6 (Receive):** 1-2 minutes
- **Step 7 (Verify):** 2-3 minutes

**Total Time: ~10-15 minutes**

---

## **Notes**

- ✅ All stock movements go through batches (not direct warehouse-to-warehouse)
- ✅ FIFO is used when deducting from source (oldest batches first)
- ✅ Batch information is preserved when receiving (batchNumber, expiryDate)
- ✅ Same batchNumber can exist in multiple warehouses
- ✅ Stock is conserved (source decrease = destination increase)

**This test verifies the complete warehouse-to-warehouse transfer flow is working correctly!**

