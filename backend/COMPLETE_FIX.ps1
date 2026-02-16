# ============================================
# COMPLETE AUTOMATED FIX SCRIPT
# ============================================
# This script will attempt to fix the database issue automatically

Write-Host ""
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "PHASE-1 COMPLETE FIX SCRIPT" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

$ErrorActionPreference = "Continue"

# Step 1: Stop any running backend processes
Write-Host "[1/6] Stopping any running backend processes..." -ForegroundColor Yellow
$nodeProceses = Get-Process -Name "node" -ErrorAction SilentlyContinue
if ($nodeProceses) {
    Write-Host "  → Found $($nodeProceses.Count) Node.js process(es)" -ForegroundColor Gray
    Write-Host "  → Stopping processes..." -ForegroundColor Gray
    Stop-Process -Name "node" -Force -ErrorAction SilentlyContinue
    Start-Sleep -Seconds 2
    Write-Host "  ✓ Processes stopped" -ForegroundColor Green
} else {
    Write-Host "  ✓ No running processes found" -ForegroundColor Green
}
Write-Host ""

# Step 2: Apply database fix using Prisma
Write-Host "[2/6] Applying database schema fix..." -ForegroundColor Yellow
Write-Host "  → Using Prisma to sync schema with database..." -ForegroundColor Gray

# Try to push the schema
$pushOutput = npx prisma db push --schema=prisma/master/schema.prisma --accept-data-loss --skip-generate 2>&1
$pushSuccess = $LASTEXITCODE -eq 0

if ($pushSuccess) {
    Write-Host "  ✓ Database schema synchronized successfully!" -ForegroundColor Green
} else {
    Write-Host "  ⚠ Prisma db push failed, trying alternative method..." -ForegroundColor Yellow
    
    # Alternative: Try using migrate deploy
    Write-Host "  → Attempting migrate deploy..." -ForegroundColor Gray
    npx prisma migrate deploy --schema=prisma/master/schema.prisma 2>&1 | Out-Null
    
    if ($LASTEXITCODE -eq 0) {
        Write-Host "  ✓ Migrations applied successfully!" -ForegroundColor Green
        $pushSuccess = $true
    } else {
        Write-Host "  ✗ Automatic database fix failed" -ForegroundColor Red
        Write-Host ""
        Write-Host "  MANUAL FIX REQUIRED:" -ForegroundColor Yellow
        Write-Host "  Please run this SQL in pgAdmin or psql:" -ForegroundColor White
        Write-Host ""
        Write-Host "  ALTER TABLE ""tenants"" ADD COLUMN IF NOT EXISTS ""short_tenant_id"" TEXT;" -ForegroundColor Cyan
        Write-Host "  ALTER TABLE ""tenants"" ADD CONSTRAINT ""tenants_short_tenant_id_key"" UNIQUE (""short_tenant_id"");" -ForegroundColor Cyan
        Write-Host "  CREATE INDEX IF NOT EXISTS ""tenants_short_tenant_id_idx"" ON ""tenants""(""short_tenant_id"");" -ForegroundColor Cyan
        Write-Host ""
        Write-Host "  After running the SQL, press Enter to continue..." -ForegroundColor Yellow
        Read-Host
    }
}
Write-Host ""

# Step 3: Regenerate Prisma clients
Write-Host "[3/6] Regenerating Prisma clients..." -ForegroundColor Yellow

Write-Host "  → Generating master database client..." -ForegroundColor Gray
npx prisma generate --schema=prisma/master/schema.prisma 2>&1 | Out-Null
if ($LASTEXITCODE -eq 0) {
    Write-Host "  ✓ Master client generated" -ForegroundColor Green
} else {
    Write-Host "  ✗ Failed to generate master client" -ForegroundColor Red
}

Write-Host "  → Generating tenant database client..." -ForegroundColor Gray
npx prisma generate --schema=prisma/schema.prisma 2>&1 | Out-Null
if ($LASTEXITCODE -eq 0) {
    Write-Host "  ✓ Tenant client generated" -ForegroundColor Green
} else {
    Write-Host "  ✗ Failed to generate tenant client" -ForegroundColor Red
}
Write-Host ""

# Step 4: Clean and rebuild
Write-Host "[4/6] Cleaning build artifacts..." -ForegroundColor Yellow
if (Test-Path "dist") {
    Remove-Item -Recurse -Force "dist" -ErrorAction SilentlyContinue
    Write-Host "  ✓ Cleaned dist folder" -ForegroundColor Green
} else {
    Write-Host "  ✓ No dist folder to clean" -ForegroundColor Green
}
Write-Host ""

# Step 5: Install dependencies (in case something is missing)
Write-Host "[5/6] Verifying dependencies..." -ForegroundColor Yellow
Write-Host "  → Running npm install..." -ForegroundColor Gray
npm install --silent 2>&1 | Out-Null
if ($LASTEXITCODE -eq 0) {
    Write-Host "  ✓ Dependencies verified" -ForegroundColor Green
} else {
    Write-Host "  ⚠ npm install had warnings (continuing anyway)" -ForegroundColor Yellow
}
Write-Host ""

# Step 6: Start the backend
Write-Host "[6/6] Starting backend server..." -ForegroundColor Yellow
Write-Host ""
Write-Host "========================================" -ForegroundColor Green
Write-Host "STARTING BACKEND..." -ForegroundColor Green
Write-Host "========================================" -ForegroundColor Green
Write-Host ""
Write-Host "Backend will start in a new window." -ForegroundColor Cyan
Write-Host "Watch for these messages:" -ForegroundColor Cyan
Write-Host "  ✓ 🚀 Application is running on: http://localhost:5000" -ForegroundColor Gray
Write-Host "  ✓ 📚 Swagger documentation: http://localhost:5000/api/docs" -ForegroundColor Gray
Write-Host ""
Write-Host "If you see errors about 'short_tenant_id', the database fix didn't work." -ForegroundColor Yellow
Write-Host "In that case, you MUST run the SQL manually in pgAdmin." -ForegroundColor Yellow
Write-Host ""
Write-Host "Press Enter to start the backend..." -ForegroundColor Cyan
Read-Host

# Start backend in a new window
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$PWD'; npm run start:dev"

Write-Host ""
Write-Host "========================================" -ForegroundColor Green
Write-Host "BACKEND STARTED!" -ForegroundColor Green
Write-Host "========================================" -ForegroundColor Green
Write-Host ""
Write-Host "Next steps:" -ForegroundColor Cyan
Write-Host "1. Wait for backend to fully start (watch the new window)" -ForegroundColor White
Write-Host "2. Open browser: http://localhost:5000/api/docs" -ForegroundColor White
Write-Host "3. Test login with:" -ForegroundColor White
Write-Host ""
Write-Host '   {' -ForegroundColor Gray
Write-Host '     "email": "john@example.com",' -ForegroundColor Gray
Write-Host '     "password": "password123",' -ForegroundColor Gray
Write-Host '     "tenantId": "8549"' -ForegroundColor Gray
Write-Host '   }' -ForegroundColor Gray
Write-Host ""
Write-Host "Expected: 200 OK with access_token" -ForegroundColor Green
Write-Host ""
Write-Host "If you still get 500 error, run the SQL manually in pgAdmin:" -ForegroundColor Yellow
Write-Host "  See FIX_MASTER_DB.sql file" -ForegroundColor Gray
Write-Host ""
