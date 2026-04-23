/**
 * Stock Transactions Module Boundary Contract
 * Defines input/output DTOs for stock transaction operations
 * All IDs only - no Prisma models exposed outside module
 */

/**
 * Input DTO for creating a stock transaction
 */
export interface CreateStockTransactionInput {
  productId: string;
  fromLocationId?: string;
  toLocationId?: string;
  quantity: number;
  transactionType: string;
  referenceType?: string;
  referenceId?: string;
  batchNumber?: string;
  expiryDate?: Date;
  createdById: string;
}

/**
 * Input DTO for updating a stock transaction
 */
export interface UpdateStockTransactionInput {
  id: string;
  quantity?: number;
  updatedById: string;
}

/**
 * Output DTO for stock transaction
 */
export interface StockTransactionOutput {
  id: string;
  productId: string;
  fromLocationId?: string;
  toLocationId?: string;
  quantity: number;
  transactionType: string;
  referenceType?: string;
  referenceId?: string;
  batchNumber?: string;
  expiryDate?: Date;
  createdById: string;
  createdAt: Date;
  updatedAt: Date;
}
