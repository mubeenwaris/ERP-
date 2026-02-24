# Step-by-step migration execution for Option B

Write-Host "=" -NoNewline -ForegroundColor Cyan
Write-Host "=" * 60 -ForegroundColor Cyan
Write-Host "  Manual Migration: Add warehouseId to ProductionOrder" -ForegroundColor Cyan
Write-Host "=" -NoNewline -ForegroundColor Cyan
Write-Host "=" * 60 -ForegroundColor Cyan
Write-Host ""

# Step 1: Display the SQL
Write-Host "STEP 1: SQL Migration to Execute" -ForegroundColor Yellow
Write-Host "-" * 60 -ForegroundColor Gray
Write-Host ""
Write-Host "Copy and run this SQL on your database:" -ForegroundColor White
Write-Host ""

$sql = Get-Content "prisma\migrations\20250224000000_add_production_order_warehouse\migration.sql" -Raw
Write-Host $sql -ForegroundColor Gray
Write-Host ""

Write-Host "Choose your method to run the SQL:" -ForegroundColor Cyan
Write-Host "  [1] Railway CLI (recommended if using Railway)" -ForegroundColor White
Write-Host "  [2] Manual copy/paste (pgAdmin, DBeaver, etc.)" -ForegroundColor White
Write-Host "  [3] I've already run the SQL manually" -ForegroundColor White
Write-Host ""

$choice = Read-Host "Enter your choice (1-3)"

if ($choice -eq "1") {
    Write-Host ""
    Write-Host "Running via Railway CLI..." -ForegroundColor Yellow
    Write-Host "Note: Make sure you're logged in and connected to the correct project" -ForegroundColor Gray
    Write-Host ""
    
    # Check if railway is connected
    railway status 2>&1 | Out-Null
    if ($LASTEXITCODE -ne 0) {
        Write-Host "⚠️  Not connected to Railway. Please run 'railway login' and 'railway link' first" -ForegroundColor Yellow
        Write-Host "   Or use option 2 to run SQL manually" -ForegroundColor Yellow
        $choice = "2"
    } else {
        Write-Host "✓ Connected to Railway" -ForegroundColor Green
        Write-Host "Executing migration SQL..." -ForegroundColor Yellow
        Get-Content "prisma\migrations\20250224000000_add_production_order_warehouse\migration.sql" | railway run psql
        if ($LASTEXITCODE -eq 0) {
            Write-Host "✓ Migration SQL executed successfully!" -ForegroundColor Green
        } else {
            Write-Host "❌ Error executing SQL. Please check the output above." -ForegroundColor Red
            Write-Host "   You may need to run it manually (option 2)" -ForegroundColor Yellow
            $choice = "2"
        }
    }
}

if ($choice -eq "2") {
    Write-Host ""
    Write-Host "Manual SQL Execution:" -ForegroundColor Yellow
    Write-Host "  1. Open your database client (pgAdmin, DBeaver, Railway dashboard, etc.)" -ForegroundColor White
    Write-Host "  2. Connect to your database" -ForegroundColor White
    Write-Host "  3. Copy the SQL above and paste it into a query window" -ForegroundColor White
    Write-Host "  4. Execute the query" -ForegroundColor White
    Write-Host ""
    $confirm = Read-Host "Press Enter after you've executed the SQL successfully"
}

if ($choice -eq "3") {
    Write-Host ""
    Write-Host "✓ Proceeding to mark migration as applied..." -ForegroundColor Green
}

# Step 2: Verify the migration
Write-Host ""
Write-Host "STEP 2: Verifying Migration" -ForegroundColor Yellow
Write-Host "-" * 60 -ForegroundColor Gray
Write-Host ""

$verify = Read-Host "Would you like to verify the migration was applied? (y/n)"
if ($verify -eq 'y' -or $verify -eq 'Y') {
    Write-Host ""
    Write-Host "Running verification query..." -ForegroundColor Yellow
    
    $verifySql = @"
SELECT column_name, data_type, is_nullable 
FROM information_schema.columns 
WHERE table_name = 'production_orders' 
AND column_name = 'warehouse_id';
"@
    
    # Try Railway first
    railway status 2>&1 | Out-Null
    if ($LASTEXITCODE -eq 0) {
        $verifySql | railway run psql -c
        Write-Host ""
        Write-Host "If you see 'warehouse_id | uuid | YES', the migration was successful!" -ForegroundColor Green
    } else {
        Write-Host "Please run this SQL to verify:" -ForegroundColor Cyan
        Write-Host $verifySql -ForegroundColor Gray
    }
}

# Step 3: Mark migration as applied
Write-Host ""
Write-Host "STEP 3: Marking Migration as Applied in Prisma" -ForegroundColor Yellow
Write-Host "-" * 60 -ForegroundColor Gray
Write-Host ""

# Load environment variables
Write-Host "Loading environment variables from .env..." -ForegroundColor Yellow
$envContent = Get-Content .env -ErrorAction SilentlyContinue
if ($envContent) {
    foreach ($line in $envContent) {
        if ($line -match '^\s*([^#][^=]*)\s*=\s*(.+)$') {
            $key = $matches[1].Trim()
            $value = $matches[2].Trim() -replace '^["'']|["'']$', ''
            [Environment]::SetEnvironmentVariable($key, $value, 'Process')
        }
    }
    Write-Host "✓ Environment variables loaded" -ForegroundColor Green
} else {
    Write-Host "⚠️  .env file not found. Make sure DATABASE_URL is set in your environment" -ForegroundColor Yellow
}

Write-Host ""
Write-Host "Marking migration as applied..." -ForegroundColor Yellow
npx prisma migrate resolve --applied 20250224000000_add_production_order_warehouse

if ($LASTEXITCODE -eq 0) {
    Write-Host "✓ Migration marked as applied!" -ForegroundColor Green
} else {
    Write-Host "❌ Error marking migration. You can run this manually:" -ForegroundColor Red
    Write-Host "   npx prisma migrate resolve --applied 20250224000000_add_production_order_warehouse" -ForegroundColor White
}

# Step 4: Generate Prisma Client
Write-Host ""
Write-Host "STEP 4: Generating Prisma Client" -ForegroundColor Yellow
Write-Host "-" * 60 -ForegroundColor Gray
Write-Host ""

Write-Host "Generating Prisma Client with updated schema..." -ForegroundColor Yellow
npx prisma generate

if ($LASTEXITCODE -eq 0) {
    Write-Host "✓ Prisma Client generated successfully!" -ForegroundColor Green
} else {
    Write-Host "❌ Error generating Prisma Client" -ForegroundColor Red
}

# Final summary
Write-Host ""
Write-Host "=" -NoNewline -ForegroundColor Cyan
Write-Host "=" * 60 -ForegroundColor Cyan
Write-Host "  Migration Complete!" -ForegroundColor Green
Write-Host "=" -NoNewline -ForegroundColor Cyan
Write-Host "=" * 60 -ForegroundColor Cyan
Write-Host ""
Write-Host "Next steps:" -ForegroundColor Cyan
Write-Host "  1. Test your application to ensure warehouseId works correctly" -ForegroundColor White
Write-Host "  2. Commit the changes:" -ForegroundColor White
Write-Host "     git add prisma backend/src frontend backend/prisma.config.js" -ForegroundColor Gray
Write-Host "     git commit -m 'db: add warehouseId to production orders'" -ForegroundColor Gray
Write-Host "  3. Push to your repository" -ForegroundColor White
Write-Host ""

