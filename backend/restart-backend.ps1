# Comprehensive Backend Restart Script
Write-Host "`n=== COMPREHENSIVE BACKEND RESTART ===" -ForegroundColor Cyan
Write-Host ""

# Step 1: Stop all Node processes
Write-Host "Step 1: Stopping all Node processes..." -ForegroundColor Yellow
Get-Process | Where-Object {$_.ProcessName -eq "node"} | Stop-Process -Force -ErrorAction SilentlyContinue
Start-Sleep -Seconds 5
Write-Host "✅ All Node processes stopped" -ForegroundColor Green
Write-Host ""

# Step 2: Clear build cache
Write-Host "Step 2: Clearing build cache..." -ForegroundColor Yellow
if (Test-Path "dist") {
    Remove-Item -Recurse -Force "dist" -ErrorAction SilentlyContinue
    Write-Host "✅ Build cache cleared" -ForegroundColor Green
} else {
    Write-Host "ℹ️  No build cache to clear" -ForegroundColor Gray
}
Write-Host ""

# Step 3: Verify Prisma Client exists
Write-Host "Step 3: Verifying Prisma Client..." -ForegroundColor Yellow
if (Test-Path "node_modules\.prisma\client\index.js") {
    Write-Host "✅ Prisma Client exists" -ForegroundColor Green
} else {
    Write-Host "⚠️  Prisma Client missing, but will be generated on start" -ForegroundColor Yellow
}
Write-Host ""

# Step 4: Verify database connectivity
Write-Host "Step 4: Testing database connectivity..." -ForegroundColor Yellow
$env:PGPASSWORD = "password"
$psqlPath = "C:\Program Files\PostgreSQL\13\bin\psql.exe"
if (-not (Test-Path $psqlPath)) {
    $pgDirs = Get-ChildItem "$env:ProgramFiles\PostgreSQL" -Directory -ErrorAction SilentlyContinue
    foreach ($dir in $pgDirs) {
        $testPath = Join-Path $dir.FullName "bin\psql.exe"
        if (Test-Path $testPath) {
            $psqlPath = $testPath
            break
        }
    }
}

try {
    $result = & $psqlPath -U postgres -h 127.0.0.1 -p 5434 -d inventory -c "SELECT 1;" 2>&1
    if ($LASTEXITCODE -eq 0) {
        Write-Host "✅ Database is accessible" -ForegroundColor Green
    } else {
        Write-Host "⚠️  Database test returned non-zero exit code" -ForegroundColor Yellow
    }
} catch {
    Write-Host "⚠️  Could not test database (this is OK if psql not in PATH)" -ForegroundColor Yellow
}
Write-Host ""

# Step 5: Start backend server
Write-Host "Step 5: Starting backend server..." -ForegroundColor Yellow
Write-Host "   This will start in a new window. Wait 30-40 seconds for it to be ready." -ForegroundColor Gray
Write-Host ""

$backendPath = Join-Path $PSScriptRoot "."
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$backendPath'; Write-Host 'Starting backend server...' -ForegroundColor Cyan; npm run start:dev" -WindowStyle Normal

Write-Host "✅ Backend server starting in new window" -ForegroundColor Green
Write-Host ""
Write-Host "=== RESTART COMPLETE ===" -ForegroundColor Green
Write-Host ""
Write-Host "Next steps:" -ForegroundColor Cyan
Write-Host "1. Wait 30-40 seconds for server to start" -ForegroundColor White
Write-Host "2. Check the new window for startup messages" -ForegroundColor White
Write-Host "3. Look for: '✅ Successfully connected to master database'" -ForegroundColor White
Write-Host "4. Test login at: http://localhost:5000/api/docs" -ForegroundColor White
Write-Host ""
Write-Host "Test credentials:" -ForegroundColor Cyan
Write-Host "  Email: john@example.com" -ForegroundColor White
Write-Host "  Password: password123" -ForegroundColor White
Write-Host "  Tenant ID: 8549" -ForegroundColor White
Write-Host ""

