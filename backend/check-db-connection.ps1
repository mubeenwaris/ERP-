# Database Connection Diagnostic Script
Write-Host "=== Database Connection Diagnostic ===" -ForegroundColor Cyan
Write-Host ""

# Check if .env file exists
if (-not (Test-Path ".env")) {
    Write-Host "❌ .env file not found!" -ForegroundColor Red
    Write-Host "Please create a .env file in the backend directory"
    exit 1
}

# Read database URLs from .env
$envContent = Get-Content ".env" -Raw
$masterDbUrl = ""
$tenantDbUrl = ""

if ($envContent -match 'MASTER_DATABASE_URL="([^"]+)"') {
    $masterDbUrl = $matches[1]
}

if ($envContent -match 'DATABASE_URL="([^"]+)"') {
    $tenantDbUrl = $matches[1]
}

Write-Host "Current Configuration:" -ForegroundColor Yellow
Write-Host "  MASTER_DATABASE_URL: $masterDbUrl"
Write-Host "  DATABASE_URL: $tenantDbUrl"
Write-Host ""

# Parse connection string
if ($masterDbUrl -match 'postgresql://([^:]+):([^@]+)@([^:]+):(\d+)/([^?]+)') {
    $dbUser = $matches[1]
    $dbPassword = $matches[2]
    $dbHost = $matches[3]
    $dbPort = $matches[4]
    $dbName = $matches[5]
    
    Write-Host "Parsed Connection Details:" -ForegroundColor Yellow
    Write-Host "  Host: $dbHost"
    Write-Host "  Port: $dbPort"
    Write-Host "  User: $dbUser"
    Write-Host "  Database: $dbName"
    Write-Host "  Password: [HIDDEN]"
    Write-Host ""
    
    # Check if PostgreSQL is running
    Write-Host "Checking if PostgreSQL is running on port $dbPort..." -ForegroundColor Cyan
    try {
        $connection = Test-NetConnection -ComputerName $dbHost -Port $dbPort -WarningAction SilentlyContinue
        if ($connection.TcpTestSucceeded) {
            Write-Host "✅ Port $dbPort is open and accepting connections" -ForegroundColor Green
        } else {
            Write-Host "❌ Port $dbPort is not accessible" -ForegroundColor Red
            Write-Host "   Please check if PostgreSQL is running" -ForegroundColor Yellow
        }
    } catch {
        Write-Host "❌ Cannot test connection to $dbHost`:$dbPort" -ForegroundColor Red
    }
    
    Write-Host ""
    Write-Host "=== Common Solutions ===" -ForegroundColor Cyan
    Write-Host ""
    Write-Host "1. Check if PostgreSQL service is running:" -ForegroundColor Yellow
    Write-Host "   Get-Service -Name postgresql*" -ForegroundColor White
    Write-Host ""
    Write-Host "2. If using Docker, check if container is running:" -ForegroundColor Yellow
    Write-Host "   docker ps" -ForegroundColor White
    Write-Host ""
    Write-Host "3. Verify database credentials:" -ForegroundColor Yellow
    Write-Host "   - Username: $dbUser" -ForegroundColor White
    Write-Host "   - Password: [check your .env file]" -ForegroundColor White
    Write-Host "   - Database: $dbName (must exist)" -ForegroundColor White
    Write-Host ""
    Write-Host "4. Try connecting manually with psql:" -ForegroundColor Yellow
    Write-Host "   psql -h $dbHost -p $dbPort -U $dbUser -d $dbName" -ForegroundColor White
    Write-Host ""
    Write-Host "5. If database doesn't exist, create it:" -ForegroundColor Yellow
    Write-Host "   psql -h $dbHost -p $dbPort -U $dbUser -d postgres -c `"CREATE DATABASE $dbName;`"" -ForegroundColor White
    Write-Host ""
} else {
    Write-Host "❌ Could not parse MASTER_DATABASE_URL" -ForegroundColor Red
    Write-Host "   Expected format: postgresql://user:password@host:port/database?schema=public" -ForegroundColor Yellow
}

Write-Host ""
Write-Host "=== Quick Fix Options ===" -ForegroundColor Cyan
Write-Host ""
Write-Host "Option 1: Update .env with correct credentials" -ForegroundColor Yellow
Write-Host "Option 2: Create database if it doesn't exist" -ForegroundColor Yellow
Write-Host "Option 3: Check if PostgreSQL is running on a different port" -ForegroundColor Yellow
Write-Host ""

