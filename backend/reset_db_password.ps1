# PostgreSQL Password Reset Script
# This script resets the 'postgres' user password to 'admin123'

$ErrorActionPreference = "Stop"

Write-Host "==========================================" -ForegroundColor Cyan
Write-Host "   POSTGRESQL PASSWORD RESET TOOL" -ForegroundColor Cyan
Write-Host "==========================================" -ForegroundColor Cyan
Write-Host ""

# 1. Find PostgreSQL Service and Data Directory
$serviceName = "postgresql-x64-18"
Write-Host "[1/6] Locating PostgreSQL 18 Service..."
try {
    $service = Get-Service -Name $serviceName
    Write-Host "   Found service: $($service.DisplayName)" -ForegroundColor Green
} catch {
    Write-Host "   ERROR: Could not find PostgreSQL 18 service!" -ForegroundColor Red
    Write-Host "   Please ensure PostgreSQL 18 is installed." -ForegroundColor Yellow
    exit 1
}

# Try to find data directory from registry or common paths
$dataDir = "C:\Program Files\PostgreSQL\18\data"
if (-not (Test-Path $dataDir)) {
    Write-Host "   ERROR: Could not find data directory at default location: $dataDir" -ForegroundColor Red
    exit 1
}
Write-Host "   Data directory: $dataDir" -ForegroundColor Green

$hbaFile = Join-Path $dataDir "pg_hba.conf"
$backupFile = Join-Path $dataDir "pg_hba.conf.bak"

# 2. Backup pg_hba.conf
Write-Host "`n[2/6] Backing up configuration..."
Copy-Item $hbaFile $backupFile -Force
Write-Host "   Backed up pg_hba.conf" -ForegroundColor Green

# 3. Modify pg_hba.conf to TRUST
Write-Host "`n[3/6] Temporarily disabling password security..."
$content = Get-Content $hbaFile
$newContent = $content -replace "scram-sha-256", "trust" -replace "md5", "trust"
Set-Content $hbaFile $newContent
Write-Host "   Security disabled (Trust mode)" -ForegroundColor Green

# 4. Restart Service
Write-Host "`n[4/6] Restarting PostgreSQL to apply changes..."
Restart-Service -Name $serviceName -Force
Start-Sleep -Seconds 5
Write-Host "   Service restarted" -ForegroundColor Green

# 5. Reset Password
Write-Host "`n[5/6] Resetting password to 'admin123'..."
$psqlPath = "C:\Program Files\PostgreSQL\18\bin\psql.exe"

if (-not (Test-Path $psqlPath)) {
    Write-Host "   ERROR: Could not find psql.exe at $psqlPath" -ForegroundColor Red
    # Try to restore config
    Copy-Item $backupFile $hbaFile -Force
    Restart-Service -Name $serviceName
    exit 1
}

$resetCmd = "ALTER USER postgres WITH PASSWORD 'admin123';"
try {
    # Run psql with username postgres (no password needed now)
    $output = & $psqlPath -U postgres -c $resetCmd 2>&1
    if ($LASTEXITCODE -eq 0) {
         Write-Host "   ✅ PASSWORD SUCCESSFULLY RESET TO: admin123" -ForegroundColor Green -BackgroundColor Black
    } else {
         throw "psql failed: $output"
    }
} catch {
    Write-Host "   ❌ Failed to reset password: $_" -ForegroundColor Red
}

# 6. Restore Security
Write-Host "`n[6/6] Restoring security settings..."
Copy-Item $backupFile $hbaFile -Force
Write-Host "   Restored original pg_hba.conf" -ForegroundColor Green

Write-Host "   Restarting service one last time..."
Restart-Service -Name $serviceName -Force
Start-Sleep -Seconds 3
Write-Host "   Service restarted" -ForegroundColor Green

# 7. Update .env file
Write-Host "`n[7/7] Updating Project .env file..."
$envFile = "c:\Users\Mubeen\factory_distribution_system\backend\.env"

if (Test-Path $envFile) {
    $envContent = Get-Content $envFile -Raw
    # Replace old password patterns with new one
    # Assuming password is between : and @ in connection string
    
    # Regex to replace password in postgresql://user:PASSWORD@host...
    $newEnvContent = $envContent -replace 'postgresql://([^:]+):([^@]+)@', 'postgresql://$1:admin123@'
    
    Set-Content $envFile $newEnvContent
    Write-Host "   ✅ Updated .env with new password!" -ForegroundColor Green
} else {
    Write-Host "   Could not find .env file" -ForegroundColor Yellow
}

Write-Host "`nDONE! You can now run the backend." -ForegroundColor Cyan
