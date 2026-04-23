/**
 * Customers Module Boundary Contract
 * Defines input/output DTOs for customer operations
 * All IDs only - no Prisma models exposed outside module
 */

/**
 * Input DTO for creating a customer
 */
export interface CreateCustomerInput {
  customerNumber: string;
  name: string;
  phone?: string;
  email?: string;
  address?: string;
  city?: string;
  territory?: string;
  defaultBrokerId?: string;
  creditLimit?: number;
  openingBalance?: number;
  openingBalanceDate?: Date;
  createdById: string;
}

/**
 * Input DTO for updating a customer
 */
export interface UpdateCustomerInput {
  id: string;
  name?: string;
  phone?: string;
  email?: string;
  address?: string;
  city?: string;
  territory?: string;
  defaultBrokerId?: string;
  creditLimit?: number;
  updatedById: string;
}

/**
 * Output DTO for customer
 */
export interface CustomerOutput {
  id: string;
  customerNumber: string;
  name: string;
  phone?: string;
  email?: string;
  address?: string;
  city?: string;
  territory?: string;
  defaultBrokerId?: string;
  creditLimit?: number;
  currentBalance: number;
  isActive: boolean;
  createdById: string;
  createdAt: Date;
  updatedAt: Date;
}
