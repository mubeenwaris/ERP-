#!/bin/bash
# Fix PostgreSQL to accept connections from host

# Update pg_hba.conf to allow connections from host
docker exec inventory_db bash -c "echo 'host    all             all             0.0.0.0/0               md5' >> /var/lib/postgresql/data/pg_hba.conf"

# Reload PostgreSQL configuration
docker exec inventory_db psql -U postgres -c "SELECT pg_reload_conf();"

echo "✅ PostgreSQL configuration updated to accept connections from host"

