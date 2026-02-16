# How to Start Backend - Fixed Connection

## The Issue
Database authentication is failing. The connection string format might need adjustment.

## Solution

### Step 1: Verify Database is Running
```powershell
docker ps | Select-String "inventory_db"
```

### Step 2: Test Direct Connection
```powershell
# From Windows, test if you can connect (requires psql installed)
psql -h 127.0.0.1 -p 5434 -U postgres -d inventory_master
# Password: password
```

### Step 3: Update .env File Manually

Open `backend/.env` in a text editor and ensure it has:

```env
MASTER_DATABASE_URL="postgresql://postgres:password@127.0.0.1:5434/inventory_master?schema=public"
DATABASE_URL="postgresql://postgres:password@127.0.0.1:5434/inventory?schema=public"
```

**Important Notes:**
- Use `127.0.0.1` not `localhost`
- Password is exactly `password` (lowercase, no quotes in the URL)
- Port is `5434` (mapped from container's 5432)

### Step 4: Run Migrations
```powershell
cd C:\Users\Mubeen\factory_distribution_system\backend
npm run master:migrate
```

### Step 5: Start Backend
```powershell
npm run start:dev
```

## Alternative: If Password is Different

If the password in your Docker container is different, check it:

```powershell
docker exec inventory_db env | Select-String "POSTGRES_PASSWORD"
```

Then update the `.env` file with the correct password.

## Still Not Working?

Try using `host.docker.internal` if you're on Windows:

```env
MASTER_DATABASE_URL="postgresql://postgres:password@host.docker.internal:5434/inventory_master?schema=public"
```

Or check if PostgreSQL is configured to accept external connections by checking `pg_hba.conf`:

```powershell
docker exec inventory_db cat /var/lib/postgresql/data/pg_hba.conf
```

