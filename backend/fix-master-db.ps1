# CRITICAL FIX: Add missing short_tenant_id column to master database
# This script fixes the "column does not exist" error

Write-Host "========================================" -ForegroundColor Red
Write-Host "CRITICAL DATABASE FIX" -ForegroundColor Red
Write-Host "========================================" -ForegroundColor Red
Write-Host ""

Write-Host "Issue: Master database is missing 'short_tenant_id' column" -ForegroundColor Yellow
Write-Host "Fix: Adding column via SQL script" -ForegroundColor Yellow
Write-Host ""

# Get database connection details from .env
Write-Host "[1/4] Reading database configuration..." -ForegroundColor Cyan

# Check if .env file exists
if (-not (Test-Path ".env")) {
    Write-Host "ERROR: .env file not found!" -ForegroundColor Red
    Write-Host "Please create .env file with MASTER_DATABASE_URL" -ForegroundColor Yellow
    exit 1
}

# Read MASTER_DATABASE_URL from .env
$envContent = Get-Content ".env" -Raw
$masterDbUrl = $null

if ($envContent -match 'MASTER_DATABASE_URL\s*=\s*"([^"]+)"') {
    $masterDbUrl = $matches[1]
} elseif ($envContent -match "MASTER_DATABASE_URL\s*=\s*'([^']+)'") {
    $masterDbUrl = $matches[1]
} elseif ($envContent -match 'MASTER_DATABASE_URL\s*=\s*([^\s]+)') {
    $masterDbUrl = $matches[1]
}

if (-not $masterDbUrl) {
    Write-Host "ERROR: MASTER_DATABASE_URL not found in .env file!" -ForegroundColor Red
    Write-Host "Please add: MASTER_DATABASE_URL=postgresql://user:pass@host:port/database" -ForegroundColor Yellow
    exit 1
}

Write-Host "  ✓ Found MASTER_DATABASE_URL" -ForegroundColor Green
Write-Host ""

# Parse connection string
Write-Host "[2/4] Parsing database connection..." -ForegroundColor Cyan

if ($masterDbUrl -match 'postgresql://([^:]+):([^@]+)@([^:]+):(\d+)/(.+?)(\?.*)?$') {
    $dbUser = $matches[1]
    $dbPass = $matches[2]
    $dbHost = $matches[3]
    $dbPort = $matches[4]
    $dbName = $matches[5]
    
    Write-Host "  Database: $dbName" -ForegroundColor Gray
    Write-Host "  Host: $dbHost:$dbPort" -ForegroundColor Gray
    Write-Host "  User: $dbUser" -ForegroundColor Gray
    Write-Host "  ✓ Connection string parsed" -ForegroundColor Green
} else {
    Write-Host "ERROR: Invalid database URL format!" -ForegroundColor Red
    Write-Host "Expected: postgresql://user:pass@host:port/database" -ForegroundColor Yellow
    exit 1
}

Write-Host ""

# Check if psql is available
Write-Host "[3/4] Checking PostgreSQL client..." -ForegroundColor Cyan

$psqlAvailable = $false
try {
    $null = Get-Command psql -ErrorAction Stop
    $psqlAvailable = $true
    Write-Host "  ✓ psql command found" -ForegroundColor Green
} catch {
    Write-Host "  ✗ psql not found in PATH" -ForegroundColor Yellow
    Write-Host "  → Will use Prisma CLI instead" -ForegroundColor Gray
}

Write-Host ""

# Apply the fix
Write-Host "[4/4] Applying database fix..." -ForegroundColor Cyan

$sqlScript = @"
DO `$`$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM information_schema.columns
        WHERE table_name = 'tenants'
        AND column_name = 'short_tenant_id'
    ) THEN
        ALTER TABLE "tenants" ADD COLUMN "short_tenant_id" TEXT;
        ALTER TABLE "tenants" ADD CONSTRAINT "tenants_short_tenant_id_key" UNIQUE ("short_tenant_id");
        CREATE INDEX "tenants_short_tenant_id_idx" ON "tenants"("short_tenant_id");
        RAISE NOTICE 'Column short_tenant_id added successfully';
    ELSE
        RAISE NOTICE 'Column short_tenant_id already exists';
    END IF;
END `$`$;
"@

if ($psqlAvailable) {
    # Use psql
    Write-Host "  → Using psql to apply fix..." -ForegroundColor Gray
    
    $env:PGPASSWORD = $dbPass
    $sqlScript | psql -h $dbHost -p $dbPort -U $dbUser -d $dbName -v ON_ERROR_STOP=1
    
    if ($LASTEXITCODE -eq 0) {
        Write-Host "  ✓ Database fix applied successfully!" -ForegroundColor Green
    } else {
        Write-Host "  ✗ Failed to apply fix" -ForegroundColor Red
        exit 1
    }
} else {
    # Use Prisma db push as fallback
    Write-Host "  → Using Prisma to apply fix..." -ForegroundColor Gray
    
    npx prisma db push --schema=prisma/master/schema.prisma --accept-data-loss --skip-generate
    
    if ($LASTEXITCODE -eq 0) {
        Write-Host "  ✓ Database schema synchronized!" -ForegroundColor Green
    } else {
        Write-Host "  ✗ Failed to synchronize schema" -ForegroundColor Red
        Write-Host ""
        Write-Host "MANUAL FIX REQUIRED:" -ForegroundColor Yellow
        Write-Host "1. Connect to your master database" -ForegroundColor White
        Write-Host "2. Run this SQL:" -ForegroundColor White
        Write-Host ""
        Write-Host $sqlScript -ForegroundColor Gray
        Write-Host ""
        exit 1
    }
}

Write-Host ""
Write-Host "========================================" -ForegroundColor Green
Write-Host "DATABASE FIX COMPLETED!" -ForegroundColor Green
Write-Host "========================================" -ForegroundColor Green
Write-Host ""

Write-Host "Next steps:" -ForegroundColor Cyan
Write-Host "1. Regenerate Prisma clients:" -ForegroundColor White
Write-Host "   npx prisma generate --schema=prisma/master/schema.prisma" -ForegroundColor Gray
Write-Host ""
Write-Host "2. Start the backend:" -ForegroundColor White
Write-Host "   npm run start:dev" -ForegroundColor Gray
Write-Host ""
Write-Host "3. Test login in Swagger:" -ForegroundColor White
Write-Host "   http://localhost:5000/api/docs" -ForegroundColor Gray
Write-Host ""
