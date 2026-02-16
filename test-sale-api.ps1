# PowerShell Script to Test Sale Creation API
# This script tests the sale creation endpoint without using the browser

Write-Host "=== Factory Distribution System - Sale Creation API Test ===" -ForegroundColor Cyan
Write-Host ""

# Configuration
$baseUrl = "http://localhost:3000"
$loginUrl = "$baseUrl/api/auth/login"
$salesUrl = "$baseUrl/api/pos/sales"

# Login credentials
$loginBody = @{
    email = "admin@inventory.com"
    password = "admin123"
    tenantId = "8549"
} | ConvertTo-Json

Write-Host "Step 1: Logging in..." -ForegroundColor Yellow
try {
    $loginResponse = Invoke-RestMethod -Uri $loginUrl -Method POST -Body $loginBody -ContentType "application/json"
    $token = $loginResponse.access_token
    Write-Host "✓ Login successful! Token received." -ForegroundColor Green
    Write-Host ""
} catch {
    Write-Host "✗ Login failed: $($_.Exception.Message)" -ForegroundColor Red
    exit 1
}

# Headers with authentication
$headers = @{
    "Authorization" = "Bearer $token"
    "Content-Type" = "application/json"
}

# Get customers
Write-Host "Step 2: Fetching customers..." -ForegroundColor Yellow
try {
    $customers = Invoke-RestMethod -Uri "$baseUrl/api/pos/customers" -Method GET -Headers $headers
    if ($customers.Count -gt 0) {
        $customerId = $customers[0].id
        Write-Host "✓ Found customer: $($customers[0].name) (ID: $customerId)" -ForegroundColor Green
    } else {
        Write-Host "✗ No customers found. Please create a customer first." -ForegroundColor Red
        exit 1
    }
    Write-Host ""
} catch {
    Write-Host "✗ Failed to fetch customers: $($_.Exception.Message)" -ForegroundColor Red
    exit 1
}

# Get warehouses (DISPATCH only)
Write-Host "Step 3: Fetching warehouses..." -ForegroundColor Yellow
try {
    $warehouses = Invoke-RestMethod -Uri "$baseUrl/api/inventory/warehouses" -Method GET -Headers $headers
    $dispatchWarehouse = $warehouses | Where-Object { $_.type -eq "DISPATCH" -and $_.status -eq "ACTIVE" } | Select-Object -First 1
    
    if ($dispatchWarehouse) {
        $warehouseId = $dispatchWarehouse.id
        Write-Host "✓ Found DISPATCH warehouse: $($dispatchWarehouse.name) (ID: $warehouseId)" -ForegroundColor Green
    } else {
        Write-Host "✗ No active DISPATCH warehouse found. Please create one first." -ForegroundColor Red
        exit 1
    }
    Write-Host ""
} catch {
    Write-Host "✗ Failed to fetch warehouses: $($_.Exception.Message)" -ForegroundColor Red
    exit 1
}

# Get products with stock
Write-Host "Step 4: Fetching products..." -ForegroundColor Yellow
try {
    $products = Invoke-RestMethod -Uri "$baseUrl/api/inventory/products" -Method GET -Headers $headers
    $activeProduct = $products | Where-Object { $_.status -eq "active" } | Select-Object -First 1
    
    if ($activeProduct) {
        $productId = $activeProduct.id
        Write-Host "✓ Found product: $($activeProduct.name) (ID: $productId)" -ForegroundColor Green
        Write-Host "  Price: $($activeProduct.selling_price)" -ForegroundColor Gray
    } else {
        Write-Host "✗ No active products found. Please create a product first." -ForegroundColor Red
        exit 1
    }
    Write-Host ""
} catch {
    Write-Host "✗ Failed to fetch products: $($_.Exception.Message)" -ForegroundColor Red
    exit 1
}

# Create sale
Write-Host "Step 5: Creating sale..." -ForegroundColor Yellow
$saleData = @{
    saleType = "RETAIL"
    customerId = $customerId
    warehouseId = $warehouseId
    saleDate = (Get-Date).ToString("yyyy-MM-ddTHH:mm:ssZ")
    taxRate = 15
    discountType = "PERCENTAGE"
    discountValue = 0
    items = @(
        @{
            itemType = "PRODUCT"
            productId = $productId
            itemName = $activeProduct.name
            quantity = 2
            unitPrice = $activeProduct.selling_price
            itemTaxRate = 15
            itemDiscountType = "PERCENTAGE"
            itemDiscountRate = 0
        }
    )
    payments = @(
        @{
            paymentMethod = "CASH"
            amount = ($activeProduct.selling_price * 2 * 1.15)
            paymentDate = (Get-Date).ToString("yyyy-MM-ddTHH:mm:ssZ")
        }
    )
} | ConvertTo-Json -Depth 10

Write-Host "Sale Data:" -ForegroundColor Gray
Write-Host $saleData -ForegroundColor Gray
Write-Host ""

try {
    $saleResponse = Invoke-RestMethod -Uri $salesUrl -Method POST -Body $saleData -Headers $headers
    Write-Host "✓ Sale created successfully!" -ForegroundColor Green
    Write-Host ""
    Write-Host "Sale Details:" -ForegroundColor Cyan
    Write-Host "  Sale Number: $($saleResponse.sale_number)" -ForegroundColor White
    Write-Host "  Sale ID: $($saleResponse.id)" -ForegroundColor White
    Write-Host "  Status: $($saleResponse.status)" -ForegroundColor White
    Write-Host "  Total Amount: $($saleResponse.total_amount)" -ForegroundColor White
    Write-Host "  Payment Status: $($saleResponse.payment_status)" -ForegroundColor White
    Write-Host ""
    Write-Host "✓ Test completed successfully!" -ForegroundColor Green
} catch {
    Write-Host "✗ Sale creation failed!" -ForegroundColor Red
    Write-Host "Error: $($_.Exception.Message)" -ForegroundColor Red
    
    if ($_.ErrorDetails.Message) {
        Write-Host "Details: $($_.ErrorDetails.Message)" -ForegroundColor Red
    }
    
    exit 1
}

Write-Host ""
Write-Host "=== Test Complete ===" -ForegroundColor Cyan
Write-Host "You can verify the sale in the database using the test-sale-creation.sql queries." -ForegroundColor Yellow
