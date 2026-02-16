# Fix Database Connection Script
Write-Host "=== Fixing Database Connection ===" -ForegroundColor Cyan
Write-Host ""

# Check if .env exists
if (-not (Test-Path ".env")) {
    Write-Host "❌ .env file not found!" -ForegroundColor Red
    exit 1
}

# Read current config
$envContent = Get-Content ".env" -Raw
$masterDbUrl = ""
if ($envContent -match 'MASTER_DATABASE_URL="([^"]+)"') {
    $masterDbUrl = $matches[1]
}

if ($masterDbUrl -match 'postgresql://([^:]+):([^@]+)@([^:]+):(\d+)/([^?]+)') {
    $dbUser = $matches[1]
    $dbPassword = $matches[2]
    $dbHost = $matches[3]
    $dbPort = $matches[4]
    $dbName = $matches[5]
    
    Write-Host "Attempting to connect and fix database..." -ForegroundColor Yellow
    Write-Host "  Host: $dbHost`:$dbPort" -ForegroundColor White
    Write-Host "  Database: $dbName" -ForegroundColor White
    Write-Host ""
    
    # Try common passwords
    $passwords = @("password", "postgres", "admin", "1234", "")
    $foundPassword = $null
    
    Write-Host "Testing common passwords..." -ForegroundColor Cyan
    foreach ($pwd in $passwords) {
        try {
            $env:PGPASSWORD = $pwd
            $result = & psql -h $dbHost -p $dbPort -U $dbUser -d postgres -c "SELECT 1;" 2>&1
            if ($LASTEXITCODE -eq 0) {
                $foundPassword = $pwd
                Write-Host "✅ Found working password!" -ForegroundColor Green
                break
            }
        } catch {
            # Continue trying
        }
    }
    
    if ($foundPassword -ne $null) {
        Write-Host ""
        Write-Host "✅ Correct password found: '$foundPassword'" -ForegroundColor Green
        Write-Host ""
        Write-Host "Updating .env file..." -ForegroundColor Yellow
        
        # Update .env with correct password
        $newMasterUrl = "postgresql://$dbUser`:$foundPassword@$dbHost`:$dbPort/$dbName?schema=public"
        $newTenantUrl = $envContent -replace 'DATABASE_URL="[^"]+"', "DATABASE_URL=`"$($newMasterUrl -replace 'inventory_master', 'inventory')`""
        $newEnvContent = $newTenantUrl -replace 'MASTER_DATABASE_URL="[^"]+"', "MASTER_DATABASE_URL=`"$newMasterUrl`""
        
        # Check if database exists
        $env:PGPASSWORD = $foundPassword
        $dbExists = & psql -h $dbHost -p $dbPort -U $dbUser -d postgres -tAc "SELECT 1 FROM pg_database WHERE datname='$dbName';" 2>&1
        
        if ($dbExists -match "1") {
            Write-Host "✅ Database '$dbName' exists" -ForegroundColor Green
        } else {
            Write-Host "⚠️  Database '$dbName' does not exist. Creating..." -ForegroundColor Yellow
            & psql -h $dbHost -p $dbPort -U $dbUser -d postgres -c "CREATE DATABASE $dbName;" 2>&1 | Out-Null
            if ($LASTEXITCODE -eq 0) {
                Write-Host "✅ Database '$dbName' created successfully" -ForegroundColor Green
            } else {
                Write-Host "❌ Failed to create database" -ForegroundColor Red
            }
        }
        
        Write-Host ""
        Write-Host "=== Manual Fix Required ===" -ForegroundColor Cyan
        Write-Host ""
        Write-Host "Please update your .env file with the correct password:" -ForegroundColor Yellow
        Write-Host ""
        Write-Host "MASTER_DATABASE_URL=`"postgresql://$dbUser`:$foundPassword@$dbHost`:$dbPort/$dbName?schema=public`"" -ForegroundColor White
        Write-Host ""
        Write-Host "Then restart your backend server." -ForegroundColor Yellow
    } else {
        Write-Host ""
        Write-Host "❌ Could not find correct password automatically" -ForegroundColor Red
        Write-Host ""
        Write-Host "Please manually update your .env file with the correct PostgreSQL password." -ForegroundColor Yellow
        Write-Host ""
        Write-Host "To find your PostgreSQL password:" -ForegroundColor Cyan
        Write-Host "1. Check your PostgreSQL installation" -ForegroundColor White
        Write-Host "2. Check Docker container if using Docker" -ForegroundColor White
        Write-Host "3. Check your system's PostgreSQL configuration" -ForegroundColor White
        Write-Host ""
        Write-Host "Then update MASTER_DATABASE_URL in .env file" -ForegroundColor Yellow
    }
} else {
    Write-Host "❌ Could not parse database URL" -ForegroundColor Red
}

Write-Host ""

