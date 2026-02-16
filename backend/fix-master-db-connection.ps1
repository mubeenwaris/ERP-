# Fix Master Database Connection
# This script creates the master database if it doesn't exist

Write-Host "Checking master database connection..." -ForegroundColor Yellow

# Check if database exists
$dbExists = docker exec inventory_db psql -U postgres -tAc "SELECT 1 FROM pg_database WHERE datname='inventory_master';" 2>&1

if ($dbExists -match "1") {
    Write-Host "✅ Master database 'inventory_master' already exists" -ForegroundColor Green
} else {
    Write-Host "❌ Master database 'inventory_master' does not exist. Creating..." -ForegroundColor Red
    
    # Create the database
    docker exec inventory_db psql -U postgres -c "CREATE DATABASE inventory_master;" 2>&1 | Out-Null
    
    if ($LASTEXITCODE -eq 0) {
        Write-Host "✅ Master database 'inventory_master' created successfully" -ForegroundColor Green
    } else {
        Write-Host "❌ Failed to create master database" -ForegroundColor Red
        exit 1
    }
}

# Run migrations
Write-Host "Running master database migrations..." -ForegroundColor Yellow
cd backend
npm run master:migrate

if ($LASTEXITCODE -eq 0) {
    Write-Host "✅ Migrations completed successfully" -ForegroundColor Green
    Write-Host ""
    Write-Host "You can now start the backend with: npm run start:dev" -ForegroundColor Cyan
} else {
    Write-Host "❌ Migrations failed" -ForegroundColor Red
    exit 1
}

