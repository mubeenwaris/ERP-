# Create Master Database Script
Write-Host "=== Creating Master Database ===" -ForegroundColor Cyan
Write-Host ""

$dbHost = "127.0.0.1"
$dbPort = "5434"
$dbUser = "postgres"
$dbPassword = "password"
$masterDbName = "inventory_master"

Write-Host "Connecting to PostgreSQL..." -ForegroundColor Yellow
Write-Host "  Host: $dbHost`:$dbPort" -ForegroundColor White
Write-Host "  User: $dbUser" -ForegroundColor White
Write-Host "  Database to create: $masterDbName" -ForegroundColor White
Write-Host ""

# Set password for psql
$env:PGPASSWORD = $dbPassword

# Check if database exists
Write-Host "Checking if database exists..." -ForegroundColor Cyan
$dbExists = & psql -h $dbHost -p $dbPort -U $dbUser -d postgres -tAc "SELECT 1 FROM pg_database WHERE datname='$masterDbName';" 2>&1

if ($dbExists -match "1") {
    Write-Host "✅ Database '$masterDbName' already exists" -ForegroundColor Green
} else {
    Write-Host "Creating database '$masterDbName'..." -ForegroundColor Yellow
    $result = & psql -h $dbHost -p $dbPort -U $dbUser -d postgres -c "CREATE DATABASE $masterDbName;" 2>&1
    
    if ($LASTEXITCODE -eq 0) {
        Write-Host "✅ Database '$masterDbName' created successfully!" -ForegroundColor Green
    } else {
        Write-Host "❌ Failed to create database" -ForegroundColor Red
        Write-Host $result -ForegroundColor Red
        Write-Host ""
        Write-Host "Trying alternative method..." -ForegroundColor Yellow
        
        # Try with docker exec
        $dockerResult = docker exec -i inventory_db psql -U postgres -c "CREATE DATABASE $masterDbName;" 2>&1
        if ($LASTEXITCODE -eq 0) {
            Write-Host "✅ Database created via Docker!" -ForegroundColor Green
        } else {
            Write-Host "❌ Failed: $dockerResult" -ForegroundColor Red
            exit 1
        }
    }
}

Write-Host ""
Write-Host "✅ Master database setup complete!" -ForegroundColor Green
Write-Host ""
Write-Host "You can now start your backend server:" -ForegroundColor Cyan
Write-Host "  npm run start:dev" -ForegroundColor White
Write-Host ""

