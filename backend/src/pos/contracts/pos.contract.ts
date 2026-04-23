/**
 * POS Module Boundary Contract
 * Defines input/output DTOs for POS operations
 * All IDs only - no Prisma models exposed outside module
 */

/**
 * Input DTO for creating a sale
 */
export interface CreateSaleInput {
  customerId?: string;
  locationId: string;
  brokerId?: string;
  saleDate: Date;
  items: SaleItemInput[];
  paymentMethod: string;
  discountAmount?: number;
  notes?: string;
  createdById: string;
}

/**
 * Input DTO for sale items
 */
export interface SaleItemInput {
  productId: string;
  quantity: number;
  unitPrice: number;
  discountAmount?: number;
  notes?: string;
}

/**
 * Input DTO for updating a sale
 */
export interface UpdateSaleInput {
  id: string;
  customerId?: string;
  discountAmount?: number;
  notes?: string;
  updatedById: string;
}

/**
 * Input DTO for creating a sale return
 */
export interface CreateSaleReturnInput {
  saleId: string;
  returnDate: Date;
  reason: string;
  items: SaleReturnItemInput[];
  createdById: string;
}

/**
 * Input DTO for sale return items
 */
export interface SaleReturnItemInput {
  saleItemId: string;
  quantity: number;
  reason?: string;
}

/**
 * Input DTO for processing payment
 */
export interface ProcessPaymentInput {
  saleId: string;
  paymentMethod: string;
  amount: number;
  referenceNumber?: string;
  processedById: string;
}

/**
 * Output DTO for sale
 */
export interface SaleOutput {
  id: string;
  saleNumber: string;
  customerId?: string;
  locationId: string;
  brokerId?: string;
  saleDate: Date;
  status: string;
  totalAmount: number;
  paidAmount: number;
  discountAmount: number;
  createdById: string;
  createdAt: Date;
  updatedAt: Date;
  items: SaleItemOutput[];
}

/**
 * Output DTO for sale items
 */
export interface SaleItemOutput {
  id: string;
  productId: string;
  quantity: number;
  unitPrice: number;
  discountAmount: number;
  subtotal: number;
  status: string;
}

/**
 * Output DTO for sale return
 */
export interface SaleReturnOutput {
  id: string;
  returnNumber: string;
  saleId: string;
  returnDate: Date;
  status: string;
  totalAmount: number;
  createdById: string;
  createdAt: Date;
  items: SaleReturnItemOutput[];
}

/**
 * Output DTO for sale return items
 */
export interface SaleReturnItemOutput {
  id: string;
  saleItemId: string;
  quantity: number;
  status: string;
}
