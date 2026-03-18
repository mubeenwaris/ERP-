/**
 * Permission Definitions
 *
 * All system permissions are defined here.
 * Format: {module}.{action}
 */

export const PERMISSIONS = {
  // Dashboard
  "dashboard.view": {
    module: "dashboard",
    action: "view",
    description: "View dashboard",
  },

  // Products
  "products.create": {
    module: "products",
    action: "create",
    description: "Create products",
  },
  "products.read": {
    module: "products",
    action: "read",
    description: "View products",
  },
  "products.update": {
    module: "products",
    action: "update",
    description: "Update products",
  },
  "products.delete": {
    module: "products",
    action: "delete",
    description: "Delete products",
  },
  "products.bulk_import": {
    module: "products",
    action: "bulk_import",
    description: "Bulk import products",
  },

  // Stock
  "stock.read": {
    module: "stock",
    action: "read",
    description: "View stock",
  },
  "stock.create": {
    module: "stock",
    action: "create",
    description: "Create batches and stock entries",
  },
  "stock.update": {
    module: "stock",
    action: "update",
    description: "Update stock and batches",
  },
  "stock.adjust": {
    module: "stock",
    action: "adjust",
    description: "Adjust stock quantities",
  },
  "stock.transfer": {
    module: "stock",
    action: "transfer",
    description: "Transfer stock between locations",
  },
  "stock.stocktake": {
    module: "stock",
    action: "stocktake",
    description: "Perform stocktake",
  },

  // POS
  "pos.create_sale": {
    module: "pos",
    action: "create_sale",
    description: "Create sales",
  },
  "pos.process_payment": {
    module: "pos",
    action: "process_payment",
    description: "Process payments",
  },
  "pos.refund": {
    module: "pos",
    action: "refund",
    description: "Process refunds",
  },
  "pos.cancel_sale": {
    module: "pos",
    action: "cancel_sale",
    description: "Cancel sales",
  },
  "pos.update_sale": {
    module: "pos",
    action: "update_sale",
    description: "Edit existing sales",
  },
  "pos.credit_sale": {
    module: "pos",
    action: "credit_sale",
    description: "Create credit sales",
  },
  "pos.view_all_sales": {
    module: "pos",
    action: "view_all_sales",
    description: "View all sales (not just own)",
  },
  "pos.create_return": {
    module: "pos",
    action: "create_return",
    description: "Create sale returns",
  },
  "pos.view_returns": {
    module: "pos",
    action: "view_returns",
    description: "View sale returns",
  },
  "pos.process_return": {
    module: "pos",
    action: "process_return",
    description: "Approve or process sale returns",
  },

  // Purchases
  "purchases.create": {
    module: "purchases",
    action: "create",
    description: "Create purchase orders",
  },
  "purchases.read": {
    module: "purchases",
    action: "read",
    description: "View purchase orders",
  },
  "purchases.update": {
    module: "purchases",
    action: "update",
    description: "Update purchase orders",
  },
  "purchases.delete": {
    module: "purchases",
    action: "delete",
    description: "Delete purchase orders",
  },
  "purchases.approve": {
    module: "purchases",
    action: "approve",
    description: "Approve purchase orders",
  },
  "purchases.receive": {
    module: "purchases",
    action: "receive",
    description: "Receive stock from purchase orders",
  },

  // Expenses
  "expenses.create": {
    module: "expenses",
    action: "create",
    description: "Create expenses",
  },
  "expenses.read": {
    module: "expenses",
    action: "read",
    description: "View expenses",
  },
  "expenses.update": {
    module: "expenses",
    action: "update",
    description: "Update expenses",
  },
  "expenses.delete": {
    module: "expenses",
    action: "delete",
    description: "Delete expenses",
  },
  "expenses.approve": {
    module: "expenses",
    action: "approve",
    description: "Approve/reject expenses",
  },
  "expenses.reports": {
    module: "expenses",
    action: "reports",
    description: "View expense reports",
  },

  // Customers
  "customers.create": {
    module: "customers",
    action: "create",
    description: "Create customers",
  },
  "customers.read": {
    module: "customers",
    action: "read",
    description: "View customers",
  },
  "customers.update": {
    module: "customers",
    action: "update",
    description: "Update customers",
  },
  "customers.delete": {
    module: "customers",
    action: "delete",
    description: "Delete customers",
  },

  // Suppliers
  "suppliers.create": {
    module: "suppliers",
    action: "create",
    description: "Create suppliers",
  },
  "suppliers.read": {
    module: "suppliers",
    action: "read",
    description: "View suppliers",
  },
  "suppliers.update": {
    module: "suppliers",
    action: "update",
    description: "Update suppliers",
  },
  "suppliers.delete": {
    module: "suppliers",
    action: "delete",
    description: "Delete suppliers",
  },

  // Locations
  "locations.create": {
    module: "locations",
    action: "create",
    description: "Create locations",
  },
  "locations.read": {
    module: "locations",
    action: "read",
    description: "View locations",
  },
  "locations.update": {
    module: "locations",
    action: "update",
    description: "Update locations",
  },
  "locations.delete": {
    module: "locations",
    action: "delete",
    description: "Delete locations",
  },

  // Users (Tenant Admin only)
  "users.create": {
    module: "users",
    action: "create",
    description: "Create users",
  },
  "users.read": {
    module: "users",
    action: "read",
    description: "View users",
  },
  "users.update": {
    module: "users",
    action: "update",
    description: "Update users",
  },
  "users.delete": {
    module: "users",
    action: "delete",
    description: "Delete users",
  },
  "users.manage_roles": {
    module: "users",
    action: "manage_roles",
    description: "Manage user roles",
  },

  // Settings
  "settings.view": {
    module: "settings",
    action: "view",
    description: "View settings",
  },
  "settings.update_branding": {
    module: "settings",
    action: "update_branding",
    description: "Update branding",
  },
  "settings.manage_roles": {
    module: "settings",
    action: "manage_roles",
    description: "Manage roles and permissions",
  },

  // Reports
  "reports.view_all": {
    module: "reports",
    action: "view_all",
    description: "View all reports",
  },
  "reports.view_own": {
    module: "reports",
    action: "view_own",
    description: "View own reports",
  },
  "reports.export": {
    module: "reports",
    action: "export",
    description: "Export reports",
  },

  // Audit
  "audit.view": {
    module: "audit",
    action: "view",
    description: "View audit logs",
  },

  // Cash
  "cash.view": {
    module: "cash",
    action: "view",
    description: "View cash operations",
  },
  "cash.count": {
    module: "cash",
    action: "count",
    description: "Count cash",
  },
  "cash.approve": {
    module: "cash",
    action: "approve",
    description: "Approve cash counts",
  },

  // Warehouses
  "warehouses.create": {
    module: "warehouses",
    action: "create",
    description: "Create warehouses",
  },
  "warehouses.view": {
    module: "warehouses",
    action: "view",
    description: "View warehouses",
  },
  "warehouses.update": {
    module: "warehouses",
    action: "update",
    description: "Update warehouses",
  },
  "warehouses.delete": {
    module: "warehouses",
    action: "delete",
    description: "Delete warehouses",
  },
  "warehouses.manage_capacity": {
    module: "warehouses",
    action: "manage_capacity",
    description: "Manage warehouse capacity",
  },
  "warehouses.assign_manager": {
    module: "warehouses",
    action: "assign_manager",
    description: "Assign warehouse managers",
  },
  // Zones
  "zones.create": {
    module: "zones",
    action: "create",
    description: "Create zones",
  },
  "zones.view": {
    module: "zones",
    action: "view",
    description: "View zones",
  },
  "zones.update": {
    module: "zones",
    action: "update",
    description: "Update zones",
  },
  "zones.delete": {
    module: "zones",
    action: "delete",
    description: "Delete zones",
  },
  "zones.manage_capacity": {
    module: "zones",
    action: "manage_capacity",
    description: "Manage zone capacity",
  },

  // HR / HRMS
  "hr.view": {
    module: "hr",
    action: "view",
    description: "View HR master data and employees",
  },
  "hr.manage_employees": {
    module: "hr",
    action: "manage_employees",
    description:
      "Create and manage employees, departments, positions, grades, and org units",
  },
  "hr.manage_attendance": {
    module: "hr",
    action: "manage_attendance",
    description: "Create and manage shifts, rosters, and attendance logs",
  },
  "hr.approve_overtime": {
    module: "hr",
    action: "approve_overtime",
    description: "Approve or reject employee overtime",
  },
  "hr.view_leave": {
    module: "hr",
    action: "view_leave",
    description: "View leave types, balances and leave requests",
  },
  "hr.apply_leave": {
    module: "hr",
    action: "apply_leave",
    description: "Apply for leave and manage own leave requests",
  },
  "hr.approve_leave": {
    module: "hr",
    action: "approve_leave",
    description: "Approve or reject leave requests (multi-level approvals)",
  },
  "hr.manage_payroll": {
    module: "hr",
    action: "manage_payroll",
    description: "Configure salary structures and manage payroll runs",
  },
  "hr.approve_payroll": {
    module: "hr",
    action: "approve_payroll",
    description: "Approve calculated payroll runs before posting",
  },
  "hr.post_payroll_finance": {
    module: "hr",
    action: "post_payroll_finance",
    description: "Post approved payroll runs to finance as financial events",
  },
} as const;

export type PermissionName = keyof typeof PERMISSIONS;

/**
 * Get all permission names as an array
 */
export function getAllPermissionNames(): PermissionName[] {
  return Object.keys(PERMISSIONS) as PermissionName[];
}

/**
 * Get permissions grouped by module
 */
export function getPermissionsByModule(): Record<string, PermissionName[]> {
  const grouped: Record<string, PermissionName[]> = {};

  for (const [name, permission] of Object.entries(PERMISSIONS)) {
    if (!grouped[permission.module]) {
      grouped[permission.module] = [];
    }
    grouped[permission.module].push(name as PermissionName);
  }

  return grouped;
}
