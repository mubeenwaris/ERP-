# Script to apply the warehouseId migration manually and mark it as applied

Write-Host "🚀 Applying ProductionOrder warehouseId Migration" -ForegroundColor Cyan
Write-Host ""

# Step 1: Load environment variables
Write-Host "📋 Loading environment variables..." -ForegroundColor Yellow
$envContent = Get-Content .env -ErrorAction SilentlyContinue
if (-not $envContent) {
    Write-Host "❌ Error: .env file not found!" -ForegroundColor Red
    exit 1
}

$dbUrl = $null
foreach ($line in $envContent) {
    if ($line -match '^\s*DATABASE_URL\s*=\s*(.+)$') {
        $dbUrl = $matches[1].Trim() -replace '^["'']|["'']$', ''
        break
    }
}

if (-not $dbUrl) {
    Write-Host "❌ Error: DATABASE_URL not found in .env file!" -ForegroundColor Red
    exit 1
}

Write-Host "✓ Found DATABASE_URL" -ForegroundColor Green
Write-Host ""

# Step 2: Check if migration SQL exists
$migrationFile = "prisma\migrations\20250224000000_add_production_order_warehouse\migration.sql"
if (-not (Test-Path $migrationFile)) {
    Write-Host "❌ Error: Migration file not found: $migrationFile" -ForegroundColor Red
    exit 1
}

Write-Host "📄 Migration SQL file found" -ForegroundColor Green
Write-Host ""

# Step 3: Show the SQL that will be executed
Write-Host "📝 Migration SQL to be executed:" -ForegroundColor Cyan
Write-Host "----------------------------------------" -ForegroundColor Gray
Get-Content $migrationFile
Write-Host "----------------------------------------" -ForegroundColor Gray
Write-Host ""

# Step 4: Ask for confirmation
$confirm = Read-Host "Do you want to apply this migration? (y/n)"
if ($confirm -ne 'y' -and $confirm -ne 'Y') {
    Write-Host "❌ Migration cancelled by user" -ForegroundColor Yellow
    exit 0
}

# Step 5: Try to apply using psql (if available)
Write-Host ""
Write-Host "🔧 Attempting to apply migration..." -ForegroundColor Yellow

# Check if psql is available
$psqlPath = Get-Command psql -ErrorAction SilentlyContinue
if ($psqlPath) {
    Write-Host "✓ Found psql, attempting to apply..." -ForegroundColor Green
    try {
        Get-Content $migrationFile | & psql $dbUrl
        if ($LASTEXITCODE -eq 0) {
            Write-Host "✓ Migration applied successfully!" -ForegroundColor Green
        } else {
            Write-Host "⚠️  psql returned error code: $LASTEXITCODE" -ForegroundColor Yellow
            Write-Host "   Please check the output above and apply manually if needed" -ForegroundColor Yellow
        }
    } catch {
        Write-Host "❌ Error running psql: $_" -ForegroundColor Red
        Write-Host "   Please apply the SQL manually using your database client" -ForegroundColor Yellow
    }
} else {
    Write-Host "⚠️  psql not found in PATH" -ForegroundColor Yellow
    Write-Host ""
    Write-Host "Please apply the SQL manually using one of these methods:" -ForegroundColor Cyan
    Write-Host "  1. Copy the SQL above and run it in pgAdmin/DBeaver" -ForegroundColor White
    Write-Host "  2. Use Railway CLI: railway run psql < $migrationFile" -ForegroundColor White
    Write-Host "  3. Use Node.js script (see APPLY_MIGRATION_MANUAL.md)" -ForegroundColor White
    Write-Host ""
    $manualConfirm = Read-Host "Have you applied the SQL manually? (y/n)"
    if ($manualConfirm -ne 'y' -and $manualConfirm -ne 'Y') {
        Write-Host "❌ Please apply the SQL first, then run this script again" -ForegroundColor Yellow
        exit 0
    }
}

# Step 6: Mark migration as applied in Prisma
Write-Host ""
Write-Host "📌 Marking migration as applied in Prisma..." -ForegroundColor Yellow

# Load all env vars for Prisma
foreach ($line in $envContent) {
    if ($line -match '^\s*([^#][^=]*)\s*=\s*(.+)$') {
        $key = $matches[1].Trim()
        $value = $matches[2].Trim() -replace '^["'']|["'']$', ''
        [Environment]::SetEnvironmentVariable($key, $value, 'Process')
    }
}

try {
    npx prisma migrate resolve --applied 20250224000000_add_production_order_warehouse
    Write-Host "✓ Migration marked as applied!" -ForegroundColor Green
} catch {
    Write-Host "❌ Error marking migration as applied: $_" -ForegroundColor Red
    Write-Host "   You can run this manually:" -ForegroundColor Yellow
    Write-Host "   npx prisma migrate resolve --applied 20250224000000_add_production_order_warehouse" -ForegroundColor White
}

# Step 7: Generate Prisma Client
Write-Host ""
Write-Host "🔨 Generating Prisma Client..." -ForegroundColor Yellow
try {
    npx prisma generate
    Write-Host "✓ Prisma Client generated!" -ForegroundColor Green
} catch {
    Write-Host "⚠️  Error generating Prisma Client: $_" -ForegroundColor Yellow
}

Write-Host ""
Write-Host "✅ Migration process complete!" -ForegroundColor Green
Write-Host ""
Write-Host "Next steps:" -ForegroundColor Cyan
Write-Host "  1. Test your application to ensure warehouseId works correctly" -ForegroundColor White
Write-Host "  2. Commit the changes: git add prisma backend/src frontend" -ForegroundColor White
Write-Host "  3. Push to your repository" -ForegroundColor White

