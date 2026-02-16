# Phase-1 Localhost Setup Script
# This script sets up databases, runs migrations, and seeds test data

Write-Host "Phase-1 Localhost Setup" -ForegroundColor Cyan
Write-Host "========================" -ForegroundColor Cyan
Write-Host ""

$ErrorActionPreference = "Stop"

# Database connection details
$dbHost = "localhost"
$dbPort = "5434"
$dbUser = "postgres"
$dbPassword = "password"
$masterDb = "inventory_master"
$tenantDb = "inventory"

# Find psql executable
$psqlPath = $null
$possiblePaths = @(
    "C:\Program Files\PostgreSQL\16\bin\psql.exe",
    "C:\Program Files\PostgreSQL\15\bin\psql.exe",
    "C:\Program Files\PostgreSQL\14\bin\psql.exe",
    "C:\Program Files\PostgreSQL\13\bin\psql.exe"
)

foreach ($path in $possiblePaths) {
    if (Test-Path $path) {
        $psqlPath = $path
        break
    }
}

# Try to find in Program Files with wildcard
if (-not $psqlPath) {
    $pgDirs = Get-ChildItem "$env:ProgramFiles\PostgreSQL" -Directory -ErrorAction SilentlyContinue
    foreach ($dir in $pgDirs) {
        $testPath = Join-Path $dir.FullName "bin\psql.exe"
        if (Test-Path $testPath) {
            $psqlPath = $testPath
            break
        }
    }
}

if (-not $psqlPath) {
    Write-Host "ERROR: PostgreSQL psql not found. Please install PostgreSQL or add it to PATH." -ForegroundColor Red
    exit 1
}

Write-Host "Found PostgreSQL at: $psqlPath" -ForegroundColor Green
Write-Host ""

# Set password environment variable
$env:PGPASSWORD = $dbPassword

# Function to execute SQL
function Execute-SQL {
    param(
        [string]$sql,
        [string]$database = "postgres"
    )
    
    $result = & $psqlPath -U $dbUser -h $dbHost -p $dbPort -d $database -c $sql 2>&1
    $exitCode = $LASTEXITCODE
    if ($exitCode -ne 0) {
        if ($result -match "already exists") {
            # Database already exists, this is fine
            return $result
        } else {
            Write-Host "WARNING: $result" -ForegroundColor Yellow
        }
    }
    return $result
}

# Step 1: Verify/Create databases
Write-Host "Step 1: Verifying databases..." -ForegroundColor Cyan
try {
    $null = & $psqlPath -U $dbUser -h $dbHost -p $dbPort -d $masterDb -c "SELECT 1;" 2>&1 | Out-Null
    Write-Host "Master database exists" -ForegroundColor Green
} catch {
    Write-Host "Creating master database..." -ForegroundColor Yellow
    $null = & $psqlPath -U $dbUser -h $dbHost -p $dbPort -d postgres -c "CREATE DATABASE $masterDb;" 2>&1
}

try {
    $null = & $psqlPath -U $dbUser -h $dbHost -p $dbPort -d $tenantDb -c "SELECT 1;" 2>&1 | Out-Null
    Write-Host "Tenant database exists" -ForegroundColor Green
} catch {
    Write-Host "Creating tenant database..." -ForegroundColor Yellow
    $null = & $psqlPath -U $dbUser -h $dbHost -p $dbPort -d postgres -c "CREATE DATABASE $tenantDb;" 2>&1
}
Write-Host "Databases ready" -ForegroundColor Green
Write-Host ""

# Step 2: Run master migrations
Write-Host "Step 2: Running master database migrations..." -ForegroundColor Cyan
npm run master:migrate
if ($LASTEXITCODE -ne 0) {
    Write-Host "ERROR: Master migrations failed" -ForegroundColor Red
    exit 1
}
Write-Host "Master migrations completed" -ForegroundColor Green
Write-Host ""

# Step 3: Run tenant migrations
Write-Host "Step 3: Running tenant database migrations..." -ForegroundColor Cyan
npm run prisma:migrate
if ($LASTEXITCODE -ne 0) {
    Write-Host "ERROR: Tenant migrations failed" -ForegroundColor Red
    exit 1
}
Write-Host "Tenant migrations completed" -ForegroundColor Green
Write-Host ""

# Step 4: Seed test tenant and user
Write-Host "Step 4: Seeding test data..." -ForegroundColor Cyan
node scripts/seed-phase1-localhost.js

if ($LASTEXITCODE -ne 0) {
    Write-Host "ERROR: Seeding failed" -ForegroundColor Red
    exit 1
}

Write-Host "Seeding completed" -ForegroundColor Green
Write-Host ""

Write-Host "Phase-1 setup completed successfully!" -ForegroundColor Green
Write-Host ""
Write-Host "Summary:" -ForegroundColor Cyan
Write-Host "   - Master DB: $masterDb" -ForegroundColor Green
Write-Host "   - Tenant DB: $tenantDb" -ForegroundColor Green
Write-Host "   - Test Tenant ID: 8549" -ForegroundColor Green
Write-Host "   - Test User: john@example.com" -ForegroundColor Green
Write-Host "   - Test Password: password123" -ForegroundColor Green
Write-Host ""
Write-Host "You can now run: npm run start:dev" -ForegroundColor Green
