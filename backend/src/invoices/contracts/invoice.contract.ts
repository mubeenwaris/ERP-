/**
 * Invoices Module Boundary Contract
 * Defines input/output DTOs for invoice operations
 * All IDs only - no Prisma models exposed outside module
 */

/**
 * Input DTO for generating an invoice from a sale
 */
export interface GenerateInvoiceInput {
  saleId: string;
  locationId: string;
  generatedById: string;
}

/**
 * Input DTO for updating an invoice
 */
export interface UpdateInvoiceInput {
  id: string;
  dueDate?: Date;
  notes?: string;
  updatedById: string;
}

/**
 * Input DTO for marking invoice as paid
 */
export interface MarkInvoicePaidInput {
  invoiceId: string;
  paymentAmount: number;
  paymentDate: Date;
  paymentMethod: string;
  referenceNumber?: string;
  processedById: string;
}

/**
 * Output DTO for invoice
 */
export interface InvoiceOutput {
  id: string;
  invoiceNumber: string;
  saleId: string;
  customerId?: string;
  invoiceDate: Date;
  dueDate?: Date;
  totalAmount: number;
  paidAmount: number;
  balanceAmount: number;
  status: string;
  createdById: string;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Output DTO for invoice payment
 */
export interface InvoicePaymentOutput {
  id: string;
  invoiceId: string;
  paymentAmount: number;
  paymentDate: Date;
  paymentMethod: string;
  referenceNumber?: string;
  processedById: string;
  createdAt: Date;
}
