/**
 * Brokers Module Boundary Contract
 * Defines input/output DTOs for broker operations
 * All IDs only - no Prisma models exposed outside module
 */

/**
 * Input DTO for creating a broker
 */
export interface CreateBrokerInput {
  name: string;
  code?: string;
  zoneId?: string;
  phone?: string;
  email?: string;
  address?: string;
  commissionRate?: number;
  createdById: string;
}

/**
 * Input DTO for updating a broker
 */
export interface UpdateBrokerInput {
  id: string;
  name?: string;
  phone?: string;
  email?: string;
  address?: string;
  commissionRate?: number;
  updatedById: string;
}

/**
 * Input DTO for calculating broker commission
 */
export interface CalculateCommissionInput {
  saleId: string;
  brokerId: string;
}

/**
 * Output DTO for broker
 */
export interface BrokerOutput {
  id: string;
  name: string;
  code?: string;
  zoneId?: string;
  phone?: string;
  email?: string;
  commissionRate?: number;
  isActive: boolean;
  createdById: string;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Output DTO for broker commission
 */
export interface BrokerCommissionOutput {
  id: string;
  brokerId: string;
  saleId: string;
  saleAmount: number;
  commissionRate: number;
  commissionAmount: number;
  status: string;
  createdById: string;
  createdAt: Date;
  approvedById?: string;
  approvedAt?: Date;
}
