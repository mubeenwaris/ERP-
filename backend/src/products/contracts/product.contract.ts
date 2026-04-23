/**
 * Products Module Boundary Contract
 * Defines input/output DTOs for product operations
 * All IDs only - no Prisma models exposed outside module
 */

/**
 * Input DTO for creating a product
 */
export interface CreateProductInput {
  name: string;
  sku: string;
  description?: string;
  categoryId?: string;
  uomId: string;
  companyId?: string;
  supplierId?: string;
  costPrice?: number;
  sellingPrice?: number;
  reorderLevel?: number;
  minStock?: number;
  maxStock?: number;
  barcode?: string;
  images?: string[];
  volume?: number;
  createdById: string;
}

/**
 * Input DTO for updating a product
 */
export interface UpdateProductInput {
  id: string;
  name?: string;
  description?: string;
  categoryId?: string;
  uomId?: string;
  supplierId?: string;
  costPrice?: number;
  sellingPrice?: number;
  reorderLevel?: number;
  minStock?: number;
  maxStock?: number;
  barcode?: string;
  images?: string[];
  volume?: number;
  updatedById: string;
}

/**
 * Output DTO for product
 */
export interface ProductOutput {
  id: string;
  name: string;
  sku: string;
  description?: string;
  categoryId?: string;
  uomId: string;
  companyId?: string;
  supplierId?: string;
  costPrice?: number;
  sellingPrice?: number;
  reorderLevel: number;
  minStock: number;
  maxStock?: number;
  barcode?: string;
  images: string[];
  volume: number;
  isActive: boolean;
  createdById: string;
  createdAt: Date;
  updatedAt: Date;
}
