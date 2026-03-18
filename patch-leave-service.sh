#!/bin/bash

# Read the current compiled file
CURRENT_FILE=$(cat /app/dist/leave/services/leave-request.service.js)

# Replace the problematic logic
NEW_FILE=$(echo "$CURRENT_FILE" | sed 's/if (leaveType.requiresApproval \&\& approverIds.length > 0)/if (leaveType.requiresApproval)/g')
NEW_FILE=$(echo "$NEW_FILE" | sed 's/if (!leaveType.requiresApproval || approverIds.length === 0)/if (!leaveType.requiresApproval)/g')

# Write the patched file back
echo "$NEW_FILE" > /app/dist/leave/services/leave-request.service.js

echo "Patched leave-request.service.js successfully"

# Restart the application
pkill -f "node dist/main.js" || true
node dist/main.js &
