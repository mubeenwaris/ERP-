# Starting the Backend Server

## Quick Start

```powershell
cd backend
npm run start:prod
```

## Development Mode

```powershell
cd backend
npm run start:dev
```

## Verify Backend is Running

After starting, you should see:
```
🚀 Application is running on: http://localhost:5000
📚 Swagger documentation: http://localhost:5000/api/docs
```

## Test Connection

Open in browser:
- Health check: http://localhost:5000/api
- Swagger docs: http://localhost:5000/api/docs

Or test with PowerShell:
```powershell
Invoke-WebRequest -Uri http://localhost:5000/api -UseBasicParsing
```

## Troubleshooting

### Port Already in Use
If port 5000 is already in use:
1. Find the process: `Get-NetTCPConnection -LocalPort 5000 | Select-Object OwningProcess`
2. Kill it: `Stop-Process -Id <PID> -Force`
3. Or change PORT in `.env` file

### Database Connection Issues
Ensure:
- PostgreSQL is running
- `MASTER_DATABASE_URL` is set in `.env`
- Database exists and migrations are run

### Environment Variables Missing
Check `.env` file has:
- `JWT_SECRET`
- `MASTER_DATABASE_URL`
- `ENCRYPTION_KEY`
- `PORT` (optional, defaults to 5000)

