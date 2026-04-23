/**
 * Production Orders Module Boundary Contract
 * Defines input/output DTOs for production order operations
 * All IDs only - no Prisma models exposed outside module
 */

/**
 * Input DTO for creating a production order
 */
export interface CreateProductionOrderInput {
  title: string;
  description?: string;
  productId: string;
  quantity: number;
  scheduledStartDate: Date;
  scheduledEndDate: Date;
  plantId: string;
  productionLineId?: string;
  priority?: string;
  materials: ProductionOrderMaterialInput[];
  createdById: string;
}

/**
 * Input DTO for production order materials
 */
export interface ProductionOrderMaterialInput {
  materialId: string;
  requiredQuantity: number;
  warehouseId?: string;
}

/**
 * Input DTO for updating a production order
 */
export interface UpdateProductionOrderInput {
  id: string;
  description?: string;
  scheduledStartDate?: Date;
  scheduledEndDate?: Date;
  priority?: string;
  updatedById: string;
}

/**
 * Input DTO for starting production
 */
export interface StartProductionInput {
  productionOrderId: string;
  startedById: string;
}

/**
 * Input DTO for completing production
 */
export interface CompleteProductionInput {
  productionOrderId: string;
  actualQuantity: number;
  completedById: string;
}

/**
 * Output DTO for production order
 */
export interface ProductionOrderOutput {
  id: string;
  orderNumber: string;
  title: string;
  description?: string;
  productId: string;
  quantity: number;
  actualQuantity: number;
  completedQuantity: number;
  scheduledStartDate: Date;
  scheduledEndDate: Date;
  actualStartDate?: Date;
  actualEndDate?: Date;
  plantId: string;
  productionLineId?: string;
  status: string;
  priority: string;
  createdById: string;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Output DTO for production order material
 */
export interface ProductionOrderMaterialOutput {
  id: string;
  productionOrderId: string;
  materialId: string;
  requiredQuantity: number;
  actualQuantity: number;
  warehouseId?: string;
}
