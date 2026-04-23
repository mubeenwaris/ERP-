/**
 * Purchase Order Module Boundary Contract
 * Defines input/output DTOs for purchase order operations
 * All IDs only - no Prisma models exposed outside module
 */

/**
 * Input DTO for creating a purchase order
 */
export interface CreatePurchaseOrderInput {
  supplierId: string;
  orderDate: Date;
  expectedDeliveryDate?: Date;
  items: PurchaseOrderItemInput[];
  notes?: string;
  createdById: string;
}

/**
 * Input DTO for purchase order items
 */
export interface PurchaseOrderItemInput {
  productId: string;
  quantity: number;
  unitPrice: number;
  expectedQuantity?: number;
  notes?: string;
}

/**
 * Input DTO for updating a purchase order
 */
export interface UpdatePurchaseOrderInput {
  id: string;
  expectedDeliveryDate?: Date;
  notes?: string;
  items?: PurchaseOrderItemInput[];
  updatedById: string;
}

/**
 * Input DTO for marking purchase order as received
 */
export interface MarkReceivedInput {
  purchaseOrderId: string;
  warehouseId: string;
  items: ReceivedItemInput[];
  receivedById: string;
}

/**
 * Input DTO for received items
 */
export interface ReceivedItemInput {
  purchaseOrderItemId: string;
  receivedQuantity: number;
  batchNumber?: string;
  expiryDate?: Date;
  locationId?: string;
}

/**
 * Input DTO for creating a purchase return
 */
export interface CreatePurchaseReturnInput {
  purchaseOrderId: string;
  returnDate: Date;
  reason: string;
  items: PurchaseReturnItemInput[];
  createdById: string;
}

/**
 * Input DTO for purchase return items
 */
export interface PurchaseReturnItemInput {
  purchaseOrderItemId: string;
  quantity: number;
  reason?: string;
}

/**
 * Output DTO for purchase order
 */
export interface PurchaseOrderOutput {
  id: string;
  orderNumber: string;
  supplierId: string;
  orderDate: Date;
  expectedDeliveryDate?: Date;
  status: string;
  totalAmount: number;
  createdById: string;
  createdAt: Date;
  updatedAt: Date;
  items: PurchaseOrderItemOutput[];
}

/**
 * Output DTO for purchase order items
 */
export interface PurchaseOrderItemOutput {
  id: string;
  productId: string;
  quantity: number;
  unitPrice: number;
  receivedQuantity: number;
  status: string;
}

/**
 * Output DTO for purchase return
 */
export interface PurchaseReturnOutput {
  id: string;
  returnNumber: string;
  purchaseOrderId: string;
  returnDate: Date;
  status: string;
  totalAmount: number;
  createdById: string;
  createdAt: Date;
  items: PurchaseReturnItemOutput[];
}

/**
 * Output DTO for purchase return items
 */
export interface PurchaseReturnItemOutput {
  id: string;
  purchaseOrderItemId: string;
  quantity: number;
  status: string;
}
