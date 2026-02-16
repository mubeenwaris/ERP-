# Test Database Connection
Write-Host "=== Testing Database Connection ===" -ForegroundColor Cyan
Write-Host ""

# Test via Docker (most reliable)
Write-Host "Testing connection via Docker..." -ForegroundColor Yellow
$result = docker exec inventory_db psql -U postgres -d inventory_master -c "SELECT version();" 2>&1

if ($LASTEXITCODE -eq 0) {
    Write-Host "✅ Connection successful via Docker!" -ForegroundColor Green
    Write-Host ""
    Write-Host "The database exists and is accessible." -ForegroundColor Green
    Write-Host ""
    Write-Host "The issue is likely:" -ForegroundColor Yellow
    Write-Host "1. Password mismatch in .env file" -ForegroundColor White
    Write-Host "2. Connection string format issue" -ForegroundColor White
    Write-Host ""
    Write-Host "Current .env should have:" -ForegroundColor Cyan
    Write-Host 'MASTER_DATABASE_URL="postgresql://postgres:password@127.0.0.1:5434/inventory_master?schema=public"' -ForegroundColor White
    Write-Host ""
    Write-Host "If password is different, update .env file accordingly." -ForegroundColor Yellow
} else {
    Write-Host "❌ Connection failed" -ForegroundColor Red
    Write-Host $result -ForegroundColor Red
}

Write-Host ""

