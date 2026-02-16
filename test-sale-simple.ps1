# Sale Creation Test with Error Handling
$ErrorActionPreference = "Stop"

Write-Host "=== Testing Sale Creation API ===" -ForegroundColor Cyan

try {
    # Step 1: Login
    Write-Host "`nStep 1: Logging in..." -ForegroundColor Yellow
    $loginBody = '{"email":"admin@inventory.com","password":"admin123","tenantId":"8549"}'
    $loginResponse = Invoke-RestMethod -Uri "http://localhost:3000/api/auth/login" -Method POST -Body $loginBody -ContentType "application/json"
    $token = $loginResponse.access_token
    Write-Host "✓ Login successful!" -ForegroundColor Green

    # Step 2: Get Customers
    Write-Host "`nStep 2: Getting customers..." -ForegroundColor Yellow
    $headers = @{
        "Authorization" = "Bearer $token"
    }
    $customers = Invoke-RestMethod -Uri "http://localhost:3000/api/pos/customers" -Method GET -Headers $headers
    
    if ($customers.Count -eq 0) {
        throw "No customers found"
    }
    
    $customer = $customers[0]
    Write-Host "✓ Found customer: $($customer.name)" -ForegroundColor Green

    # Step 3: Get Warehouses
    Write-Host "`nStep 3: Getting warehouses..." -ForegroundColor Yellow
    $warehouses = Invoke-RestMethod -Uri "http://localhost:3000/api/inventory/warehouses" -Method GET -Headers $headers
    $warehouse = $warehouses | Where-Object { $_.type -eq "DISPATCH" -and $_.status -eq "ACTIVE" } | Select-Object -First 1
    
    if (-not $warehouse) {
        throw "No active DISPATCH warehouse found"
    }
    
    Write-Host "✓ Found warehouse: $($warehouse.name)" -ForegroundColor Green

    # Step 4: Get Products
    Write-Host "`nStep 4: Getting products..." -ForegroundColor Yellow
    $products = Invoke-RestMethod -Uri "http://localhost:3000/api/inventory/products" -Method GET -Headers $headers
    $product = $products | Where-Object { $_.status -eq "active" } | Select-Object -First 1
    
    if (-not $product) {
        throw "No active products found"
    }
    
    Write-Host "✓ Found product: $($product.name) - Price: $($product.selling_price)" -ForegroundColor Green

    # Step 5: Create Sale
    Write-Host "`nStep 5: Creating sale..." -ForegroundColor Yellow
    $totalAmount = $product.selling_price * 2 * 1.15
    $saleBody = @"
{
  "saleType": "RETAIL",
  "customerId": "$($customer.id)",
  "warehouseId": "$($warehouse.id)",
  "saleDate": "$(Get-Date -Format 'yyyy-MM-ddTHH:mm:ssZ')",
  "taxRate": 15,
  "discountType": "PERCENTAGE",
  "discountValue": 0,
  "items": [
    {
      "itemType": "PRODUCT",
      "productId": "$($product.id)",
      "itemName": "$($product.name)",
      "quantity": 2,
      "unitPrice": $($product.selling_price),
      "itemTaxRate": 15,
      "itemDiscountType": "PERCENTAGE",
      "itemDiscountRate": 0
    }
  ],
  "payments": [
    {
      "paymentMethod": "CASH",
      "amount": $totalAmount,
      "paymentDate": "$(Get-Date -Format 'yyyy-MM-ddTHH:mm:ssZ')"
    }
  ]
}
"@

    Write-Host "`nSending request to create sale..." -ForegroundColor Gray
    $headers["Content-Type"] = "application/json"
    $sale = Invoke-RestMethod -Uri "http://localhost:3000/api/pos/sales" -Method POST -Body $saleBody -Headers $headers

    Write-Host "`n=== Sale Created Successfully! ===" -ForegroundColor Green
    Write-Host "Sale Number: $($sale.sale_number)" -ForegroundColor Cyan
    Write-Host "Sale ID: $($sale.id)" -ForegroundColor Cyan
    Write-Host "Status: $($sale.status)" -ForegroundColor Cyan
    Write-Host "Total Amount: $($sale.total_amount)" -ForegroundColor Cyan
    Write-Host "Payment Status: $($sale.payment_status)" -ForegroundColor Cyan
    
} catch {
    Write-Host "`n✗ Error occurred!" -ForegroundColor Red
    Write-Host "Message: $($_.Exception.Message)" -ForegroundColor Red
    
    if ($_.ErrorDetails.Message) {
        Write-Host "Details: $($_.ErrorDetails.Message)" -ForegroundColor Red
    }
    
    Write-Host "`nFull Error:" -ForegroundColor Yellow
    Write-Host $_ -ForegroundColor Yellow
    exit 1
}
