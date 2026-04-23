/**
 * Suppliers Module Boundary Contract
 * Defines input/output DTOs for supplier operations
 * All IDs only - no Prisma models exposed outside module
 */

/**
 * Input DTO for creating a supplier
 */
export interface CreateSupplierInput {
  name: string;
  code?: string;
  phone?: string;
  email?: string;
  address?: string;
  city?: string;
  taxId?: string;
  openingBalance?: number;
  openingBalanceDate?: Date;
  createdById: string;
}

/**
 * Input DTO for updating a supplier
 */
export interface UpdateSupplierInput {
  id: string;
  name?: string;
  phone?: string;
  email?: string;
  address?: string;
  city?: string;
  taxId?: string;
  updatedById: string;
}

/**
 * Output DTO for supplier
 */
export interface SupplierOutput {
  id: string;
  name: string;
  code?: string;
  phone?: string;
  email?: string;
  address?: string;
  city?: string;
  taxId?: string;
  currentBalance: number;
  isActive: boolean;
  createdById: string;
  createdAt: Date;
  updatedAt: Date;
}
