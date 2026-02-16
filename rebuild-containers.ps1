# Rebuild Docker Containers Script
# This script stops, rebuilds, and restarts all containers

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "Rebuilding Docker Containers" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# Step 1: Stop all containers
Write-Host "Step 1: Stopping containers..." -ForegroundColor Yellow
docker-compose down
if ($LASTEXITCODE -ne 0) {
    Write-Host "Warning: Error stopping containers" -ForegroundColor Red
}

Write-Host ""

# Step 2: Rebuild containers
Write-Host "Step 2: Rebuilding containers (this may take a while)..." -ForegroundColor Yellow
docker-compose build --no-cache
if ($LASTEXITCODE -ne 0) {
    Write-Host "Error: Failed to rebuild containers" -ForegroundColor Red
    exit 1
}

Write-Host ""

# Step 3: Start containers
Write-Host "Step 3: Starting containers..." -ForegroundColor Yellow
docker-compose up -d
if ($LASTEXITCODE -ne 0) {
    Write-Host "Error: Failed to start containers" -ForegroundColor Red
    exit 1
}

Write-Host ""

# Step 4: Wait for services to be ready
Write-Host "Step 4: Waiting for services to start..." -ForegroundColor Yellow
Start-Sleep -Seconds 10

Write-Host ""

# Step 5: Check container status
Write-Host "Step 5: Checking container status..." -ForegroundColor Yellow
docker-compose ps

Write-Host ""

# Step 6: Show logs
Write-Host "Step 6: Recent backend logs (last 20 lines):" -ForegroundColor Yellow
Write-Host "========================================" -ForegroundColor Cyan
docker-compose logs --tail=20 backend

Write-Host ""
Write-Host "========================================" -ForegroundColor Green
Write-Host "Rebuild Complete!" -ForegroundColor Green
Write-Host "========================================" -ForegroundColor Green
Write-Host ""
Write-Host "Next steps:" -ForegroundColor Cyan
Write-Host "1. Verify containers are running: docker-compose ps" -ForegroundColor White
Write-Host "2. Check backend logs: docker-compose logs -f backend" -ForegroundColor White
Write-Host "3. Test API endpoints to verify everything works" -ForegroundColor White
Write-Host ""

