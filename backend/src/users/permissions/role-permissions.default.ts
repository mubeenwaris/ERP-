import { PermissionName } from './permission.definitions';
import { UserRole } from '@prisma/client';

/**
 * Default Role-Permission Mappings
 * 
 * Defines which permissions each role has by default.
 * These will be assigned when a tenant database is provisioned.
 */

export const DEFAULT_ROLE_PERMISSIONS: Record<UserRole, PermissionName[]> = {
  ADMIN: [
    // Admin has ALL permissions
    'dashboard.view',
    'products.create',
    'products.read',
    'products.update',
    'products.delete',
    'products.bulk_import',
    'stock.read',
    'stock.adjust',
    'stock.transfer',
    'stock.stocktake',
    'pos.create_sale',
    'pos.process_payment',
    'pos.refund',
    'pos.create_return',
    'pos.view_returns',
    'pos.process_return',
    'pos.cancel_sale',
    'pos.update_sale',
    'pos.credit_sale',
    'pos.view_all_sales',
    'purchases.create',
    'purchases.read',
    'purchases.update',
    'purchases.delete',
    'purchases.approve',
    'purchases.receive',
    'customers.create',
    'customers.read',
    'customers.update',
    'customers.delete',
    'suppliers.create',
    'suppliers.read',
    'suppliers.update',
    'suppliers.delete',
    'locations.create',
    'locations.read',
    'locations.update',
    'locations.delete',
    'users.create',
    'users.read',
    'users.update',
    'users.delete',
    'users.manage_roles',
    'settings.view',
    'settings.update_branding',
    'settings.manage_roles',
    'reports.view_all',
    'reports.export',
    'audit.view',
    'cash.view',
    'cash.count',
    'cash.approve',
  ],

  MANAGER: [
    'dashboard.view',
    'products.create',
    'products.read',
    'products.update',
    'products.delete',
    'products.bulk_import',
    'stock.read',
    'stock.adjust',
    'stock.transfer',
    'stock.stocktake',
    'pos.create_return',
    'pos.view_returns',
    'pos.view_all_sales',
    'purchases.create',
    'purchases.read',
    'purchases.update',
    'purchases.delete',
    'purchases.approve',
    'purchases.receive',
    'customers.create',
    'customers.read',
    'customers.update',
    'customers.delete',
    'suppliers.create',
    'suppliers.read',
    'suppliers.update',
    'suppliers.delete',
    'locations.create',
    'locations.read',
    'locations.update',
    'locations.delete',
    'settings.view',
    'settings.update_branding',
    'reports.view_all',
    'reports.export',
    'audit.view',
    'cash.view',
    'cash.count',
    'cash.approve',
  ],

  SALES_PERSON: [
    'dashboard.view',
    'pos.create_sale',
    'pos.process_payment',
    'pos.credit_sale',
    'pos.view_all_sales',
    'customers.create',
    'customers.read',
    'customers.update',
    'products.read',
    'stock.read',
    'reports.view_own',
  ],

  CASHIER: [
    'dashboard.view',
    'pos.create_sale',
    'pos.process_payment',
    'pos.view_all_sales',
    'customers.read',
    'products.read',
    'stock.read',
  ],

  WAREHOUSE_STAFF: [
    'dashboard.view',
    'stock.read',
    'stock.adjust',
    'stock.transfer',
    'stock.stocktake',
    'products.read',
    'locations.read',
    'purchases.receive',
    'reports.view_own',
  ],

  ACCOUNTANT: [
    'dashboard.view',
    'purchases.read',
    'pos.view_all_sales',
    'pos.view_returns',
    'customers.read',
    'reports.view_all',
    'reports.export',
    'audit.view',
    'cash.view',
  ],

  VIEWER: [
    'dashboard.view',
    'products.read',
    'stock.read',
    'purchases.read',
    'pos.view_all_sales',
    'customers.read',
    'suppliers.read',
    'locations.read',
    'reports.view_all',
  ],

  STAFF: [
    'dashboard.view',
    'products.read',
    'stock.read',
  ],
};

/**
 * Get default permissions for a role
 */
export function getDefaultPermissionsForRole(role: UserRole): PermissionName[] {
  return DEFAULT_ROLE_PERMISSIONS[role] || [];
}

