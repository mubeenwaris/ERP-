# Fix Database Connection Script
Write-Host "🔧 Fixing Database Connection..." -ForegroundColor Yellow

# Step 1: Stop and remove database container
Write-Host "`n1. Stopping database container..." -ForegroundColor Cyan
docker stop inventory_db 2>&1 | Out-Null
docker rm inventory_db 2>&1 | Out-Null

# Step 2: Remove volume (WARNING: This deletes data!)
Write-Host "2. Removing database volume..." -ForegroundColor Cyan
docker volume rm factory_distribution_system_postgres_data 2>&1 | Out-Null

# Step 3: Start fresh database
Write-Host "3. Starting fresh database container..." -ForegroundColor Cyan
docker-compose up -d db

# Step 4: Wait for database to be ready
Write-Host "4. Waiting for database to be ready..." -ForegroundColor Cyan
Start-Sleep -Seconds 10

# Step 5: Verify connection
Write-Host "5. Verifying database connection..." -ForegroundColor Cyan
$testResult = docker exec inventory_db psql -U postgres -d inventory_master -c "SELECT 1;" 2>&1

if ($testResult -match "1 row") {
    Write-Host "✅ Database is ready!" -ForegroundColor Green
    
    # Step 6: Run migrations
    Write-Host "`n6. Running migrations..." -ForegroundColor Cyan
    Set-Location backend
    npm run master:migrate
    
    if ($LASTEXITCODE -eq 0) {
        Write-Host "`n✅ SUCCESS! Database connection fixed!" -ForegroundColor Green
        Write-Host "You can now start the backend with: npm run start:dev" -ForegroundColor Cyan
    } else {
        Write-Host "`n❌ Migrations failed. Check the error above." -ForegroundColor Red
    }
} else {
    Write-Host "`n❌ Database connection test failed. Try again." -ForegroundColor Red
    Write-Host "Test result: $testResult" -ForegroundColor Yellow
}

