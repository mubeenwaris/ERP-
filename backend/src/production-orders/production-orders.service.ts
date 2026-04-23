import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from "@nestjs/common";
import { ProductionOrdersRepository } from "./production-orders.repository";
import {
  CreateProductionOrderDto,
  UpdateProductionOrderDto,
  ProductionOrderStatus,
  UpdateMaterialsListDto,
} from "./dto/production-order.dto";
import { AuditService } from "../audit/audit.service";
import { StockLedgerService } from "../common/services/stock-ledger.service";
import { FinancialEventService } from "../common/services/financial-event.service";
import { CapacityService } from "../common/services/capacity.service";
import {
  PrismaClient,
  Prisma,
  StockTransactionType,
  BatchStatus,
} from "@prisma/client";

@Injectable()
export class ProductionOrdersService {
  constructor(
    private readonly productionOrdersRepository: ProductionOrdersRepository,
    private readonly auditService: AuditService,
    private readonly stockLedgerService: StockLedgerService,
    private readonly financialEventService: FinancialEventService,
    private readonly capacityService: CapacityService,
  ) {}

  async create(
    tenantClient: PrismaClient,
    createDto: CreateProductionOrderDto,
    tenantId: string,
    userId: string,
  ) {
    const plant = await this.productionOrdersRepository.validatePlant(
      createDto.plantId,
      tenantId,
    );
    if (!plant) throw new BadRequestException("Plant not found");

    const product = await this.productionOrdersRepository.validateProduct(
      createDto.productId,
      tenantId,
    );
    if (!product) throw new BadRequestException("Product not found");

    if (createDto.productionLineId) {
      const productionLine =
        await this.productionOrdersRepository.validateProductionLine(
          createDto.productionLineId,
          tenantId,
          createDto.plantId,
        );
      if (!productionLine)
        throw new BadRequestException(
          "Production line not found or does not belong to plant",
        );
    }

    if (!createDto.orderNumber) {
      createDto.orderNumber = await this.generateOrderNumber(tenantId);
    }

    // Auto-populate materials from BOM if not provided
    if (
      !createDto.materialIds &&
      (!(createDto as any).materials ||
        (createDto as any).materials.length === 0)
    ) {
      const activeBOM = await tenantClient.bOM.findFirst({
        where: {
          productId: createDto.productId,
          tenantId,
          isActive: true,
          deletedAt: null,
        },
        include: {
          items: true,
        },
      });

      if (activeBOM && activeBOM.items.length > 0) {
        (createDto as any).materials = activeBOM.items.map((item) => ({
          materialId: item.materialId,
          requiredQuantity: item.quantity * createDto.quantity,
          // NOTE: warehouseId must be provided by user for each material
          // We cannot auto-populate warehouse from BOM
        }));
      }
    }

    // Validate that all materials have warehouseId
    if (createDto.materials) {
      for (const material of createDto.materials) {
        if (!material.warehouseId) {
          throw new BadRequestException(
            `Warehouse ID is required for material ${material.materialId}`,
          );
        }
      }
    }

    // Use transaction for stock deduction
    const productionOrder = await this.productionOrdersRepository.createWithStockDeduction(
      createDto,
      tenantId,
      userId,
    );

    await this.auditService.log(
      tenantClient,
      userId,
      "USER",
      "ProductionOrder",
      productionOrder.id,
      "CREATE",
      undefined,
      productionOrder,
    );

    return productionOrder;
  }

  async getProductionStats(tenantId: string, plantId?: string) {
    return this.productionOrdersRepository.getProductionStats(
      tenantId,
      plantId,
    );
  }

  async findAll(tenantId: string, filters: any) {
    return this.productionOrdersRepository.findAll(tenantId, filters);
  }

  async findOne(id: string, tenantId: string) {
    const productionOrder = await this.productionOrdersRepository.findOne(
      id,
      tenantId,
    );
    if (!productionOrder) {
      throw new NotFoundException("Production order not found");
    }
    return productionOrder;
  }

  async update(
    tenantClient: PrismaClient,
    id: string,
    updateDto: UpdateProductionOrderDto,
    tenantId: string,
    userId: string,
  ) {
    const existingOrder = await this.findOne(id, tenantId);

    if (updateDto.status && updateDto.status !== existingOrder.status) {
      if (
        !this.isValidStatusTransition(existingOrder.status, updateDto.status)
      ) {
        throw new BadRequestException(
          `Invalid status transition from ${existingOrder.status} to ${updateDto.status}`,
        );
      }
    }

    const updatedOrder = await this.productionOrdersRepository.update(
      id,
      updateDto,
      tenantId,
    );

    await this.auditService.log(
      tenantClient,
      userId,
      "USER",
      "ProductionOrder",
      id,
      "UPDATE",
      existingOrder,
      updatedOrder,
    );

    if (
      updateDto.status === ProductionOrderStatus.APPROVED &&
      existingOrder.status !== ProductionOrderStatus.APPROVED
    ) {
      await this.autoCreateMaterialRequest(tenantClient, id, userId);
    }

    return updatedOrder;
  }

  async remove(
    tenantClient: PrismaClient,
    id: string,
    tenantId: string,
    userId: string,
  ) {
    const existingOrder = await this.findOne(id, tenantId);
    const currentStatus = String(existingOrder.status);
    const isDraftLike =
      currentStatus === ProductionOrderStatus.DRAFT ||
      currentStatus === "PENDING";

    if (!isDraftLike) {
      throw new BadRequestException(
        "Can only delete production orders in DRAFT/PENDING status",
      );
    }

    await this.productionOrdersRepository.remove(id, tenantId);

    await this.auditService.log(
      tenantClient,
      userId,
      "USER",
      "ProductionOrder",
      id,
      "DELETE",
      existingOrder,
      undefined,
    );
  }

  async updateStatus(
    tenantClient: PrismaClient,
    id: string,
    status: ProductionOrderStatus,
    tenantId: string,
    userId: string,
  ) {
    const existingOrder = await this.findOne(id, tenantId);

    if (!this.isValidStatusTransition(existingOrder.status, status)) {
      throw new BadRequestException(
        `Invalid status transition from ${existingOrder.status} to ${status}`,
      );
    }

    const updatedOrder = await this.productionOrdersRepository.updateStatus(
      id,
      status,
      tenantId,
    );

    await this.auditService.log(
      tenantClient,
      userId,
      "USER",
      "ProductionOrder",
      id,
      "UPDATE",
      { status: existingOrder.status },
      { status },
    );

    if (
      status === ProductionOrderStatus.APPROVED &&
      existingOrder.status !== ProductionOrderStatus.APPROVED
    ) {
      await this.autoCreateMaterialRequest(tenantClient, id, userId);
    }

    if (
      status === ProductionOrderStatus.IN_PROGRESS &&
      existingOrder.status !== ProductionOrderStatus.IN_PROGRESS
    ) {
      const materials = await this.getOrPopulateMaterials(
        tenantClient,
        id,
        existingOrder,
      );

      try {
        await this.autoCreateMaterialTransfer(
          tenantClient,
          id,
          existingOrder,
          materials,
          userId,
          tenantId,
        );
      } catch (transferError) {
        console.warn(
          `Failed to auto-create material transfer: ${transferError.message}`,
        );
      }
    }

    return updatedOrder;
  }

  async updateMaterials(
    tenantClient: PrismaClient,
    id: string,
    updateDto: UpdateMaterialsListDto,
    tenantId: string,
    userId: string,
  ) {
    const existingOrder = await this.findOne(id, tenantId);

    // Process materials updates
    for (const item of updateDto.materials) {
      if (item.id) {
        // Update existing material entry
        await tenantClient.productionOrderMaterial.updateMany({
          where: {
            id: item.id,
            productionOrderId: id,
          },
          data: {
            requiredQuantity: item.requiredQuantity,
            warehouseId: item.warehouseId,
          } as any,
        });
      } else {
        // Create new material entry
        await tenantClient.productionOrderMaterial.create({
          data: {
            productionOrderId: id,
            materialId: item.materialId,
            requiredQuantity: item.requiredQuantity,
            warehouseId: item.warehouseId,
          } as any,
        });
      }
    }

    // Log the update
    await this.auditService.log(
      tenantClient,
      userId,
      "USER",
      "ProductionOrder",
      id,
      "UPDATE",
      { action: "UPDATE_MATERIALS" },
      updateDto,
    );

    return this.findOne(id, tenantId);
  }

  async startProduction(
    tenantClient: PrismaClient,
    id: string,
    tenantId: string,
    userId: string,
  ) {
    const existingOrder = await this.findOne(id, tenantId);

    if (existingOrder.status !== ProductionOrderStatus.PLANNED) {
      throw new BadRequestException(
        "Can only start production orders that are in PLANNED status",
      );
    }

    const materials = await this.getOrPopulateMaterials(
      tenantClient,
      id,
      existingOrder,
    );

    // Validate stock availability
    for (const material of materials) {
      const stockBalances = await tenantClient.warehouseStockBalance.findMany({
        where: { productId: material.materialId },
      });
      // Allow starting if stock is either available OR reserved
      const totalAvailable = stockBalances.reduce(
        (sum, b) =>
          sum + Number(b.availableQuantity) + Number(b.reservedQuantity),
        0,
      );

      if (totalAvailable < material.requiredQuantity) {
        throw new BadRequestException(
          `Insufficient stock for ${material.material.name}. Required: ${material.requiredQuantity}, Available (incl. reserved): ${totalAvailable}`,
        );
      }
    }

    const updatedOrder = await tenantClient.productionOrder.update({
      where: { id },
      data: {
        status: ProductionOrderStatus.IN_PROGRESS,
        actualStartDate: new Date(),
      },
    });

    try {
      await this.autoCreateMaterialTransfer(
        tenantClient,
        id,
        existingOrder,
        materials,
        userId,
        tenantId,
      );
    } catch (transferError) {
      console.warn(
        `Failed to auto-create material transfer: ${transferError.message}`,
      );
    }

    await this.auditService.log(
      tenantClient,
      userId,
      "USER",
      "ProductionOrder",
      id,
      "UPDATE",
      { status: existingOrder.status },
      { status: ProductionOrderStatus.IN_PROGRESS },
    );

    return updatedOrder;
  }

  private async autoCreateMaterialRequest(
    tenantClient: PrismaClient,
    productionOrderId: string,
    userId: string,
  ) {
    try {
      const order = await tenantClient.productionOrder.findUnique({
        where: { id: productionOrderId },
        include: {
          materials: { include: { material: true } },
          product: true,
          plant: true,
        },
      });

      if (!order) return;

      const materials = await this.getOrPopulateMaterials(
        tenantClient,
        productionOrderId,
        order,
      );

      if (materials.length === 0) return;

      const warehouse = await tenantClient.warehouse.findFirst({
        where: {
          warehouseType: "STORAGE" as any,
          locationId: order.plant.locationId,
        },
      });

      if (!warehouse) return;

      const materialRequest = await tenantClient.materialRequest.create({
        data: {
          requestNumber: `MR-${productionOrderId.substring(0, 8)}-${Date.now()}`,
          title: `Materials for ${order.product?.name || "PO"}`,
          description: `Auto-created for PO ${order.orderNumber}`,
          plantId: order.plantId,
          productionOrderId: productionOrderId,
          tenantId: order.tenantId,
          status: "PENDING",
          requestType: "PRODUCTION",
          requiredDate: new Date(),
          requestedById: userId,
          items: {
            create: materials.map((m) => ({
              materialId: m.materialId,
              requestedQuantity: m.requiredQuantity,
              approvedQuantity: m.requiredQuantity,
            })),
          },
        },
      });

      await tenantClient.materialRequest.update({
        where: { id: materialRequest.id },
        data: {
          status: "APPROVED",
          approvedById: userId,
          approvedDate: new Date(),
        },
      });

      // Update ProductionOrderMaterial with warehouseId if not already set
      await tenantClient.productionOrderMaterial.updateMany({
        where: {
          productionOrderId,
          warehouseId: null,
        },
        data: { warehouseId: warehouse.id },
      } as any);

      const approvedItems = await tenantClient.materialRequestItem.findMany({
        where: { materialRequestId: materialRequest.id },
      });

      for (const item of approvedItems) {
        try {
          await this.stockLedgerService.recordMovement(tenantClient, {
            warehouseId: warehouse.id,
            productId: item.materialId,
            quantity: Number(item.approvedQuantity || item.requestedQuantity),
            movementType: StockTransactionType.RESERVED,
            referenceId: materialRequest.id,
            referenceType: "MaterialRequest",
            remarks: `Stock reserved for PO ${order.orderNumber}`,
            userId,
          });
        } catch (e) {
          console.warn(
            `Stock reservation failed for ${item.materialId}: ${e.message}`,
          );
        }
      }
    } catch (error) {
      console.warn(`Error in auto MR: ${error.message}`);
    }
  }

  private async autoCreateMaterialTransfer(
    tenantClient: PrismaClient,
    productionOrderId: string,
    productionOrder: any,
    materials: any[],
    userId: string,
    tenantId: string,
  ) {
    try {
      const plant = await tenantClient.plant.findUnique({
        where: { id: productionOrder.plantId },
        include: { location: true },
      });

      if (!plant || !plant.location) return;

      const storageWarehouse = await tenantClient.warehouse.findFirst({
        where: {
          warehouseType: "STORAGE" as any,
          locationId: plant.location.id,
        },
      });

      if (!storageWarehouse) {
        console.warn(
          `No storage warehouse found for plant location ${plant.location.id}`,
        );
        return;
      }

      if (materials.length > 0) {
        const materialTransfer = await tenantClient.materialTransfer.create({
          data: {
            transferNumber: `MT-${productionOrderId.substring(0, 8)}-${Date.now()}`,
            title: `Materials Transfer for PO ${productionOrder.orderNumber}`,
            description: `Auto-created transfer for PO ${productionOrder.orderNumber}`,
            status: "APPROVED",
            transferType: "WAREHOUSE_TO_PLANT",
            sourceLocationType: "WAREHOUSE",
            sourceLocationId: storageWarehouse.id,
            destinationLocationType: "PLANT",
            destinationLocationId: productionOrder.plantId,
            tenantId,
            requestedById: userId,
            scheduledDate: new Date(),
            items: {
              create: materials.map((m) => ({
                materialId: m.materialId,
                quantity: Number(m.requiredQuantity),
              })),
            },
          } as any,
        });

        for (const mat of materials) {
          try {
            await this.stockLedgerService.recordMovement(tenantClient, {
              productId: mat.materialId,
              warehouseId: mat.warehouseId || storageWarehouse.id,
              quantity: -Number(mat.requiredQuantity),
              movementType: StockTransactionType.TRANSFER_OUT,
              referenceType: "MaterialTransfer",
              referenceId: materialTransfer.id,
              remarks: `Transfer to Production for PO ${productionOrder.orderNumber}`,
              userId,
              useFIFO: true,
            });

            // Update ProductionOrderMaterial to reflect issued quantity
            await tenantClient.productionOrderMaterial.update({
              where: { id: mat.id },
              data: {
                actualQuantity: { increment: Number(mat.requiredQuantity) },
              },
            });
          } catch (e) {
            console.warn(
              `Transfer reduction failed for ${mat.materialId}: ${e.message}`,
            );
          }
        }
      }
    } catch (error) {
      console.warn(`Error in auto transfer: ${error.message}`);
    }
  }

  async completeProduction(
    tenantClient: PrismaClient,
    productionOrderId: string,
    completedQuantity: number,
    completerId: string,
    tenantId: string,
  ): Promise<{
    productionOrder: any;
    finishedGoodsBatch: any;
    productionCost: number;
    costPerUnit: number;
  }> {
    const po = await tenantClient.productionOrder.findUnique({
      where: { id: productionOrderId },
      include: {
        product: true,
        plant: { include: { location: true } },
        materials: { include: { material: true } },
      },
    });

    if (!po) throw new NotFoundException(`PO ${productionOrderId} not found`);
    if (po.status !== "IN_PROGRESS")
      throw new BadRequestException(
        `Status is ${po.status}, must be IN_PROGRESS`,
      );

    const finalQty =
      completedQuantity !== undefined
        ? completedQuantity
        : Number(po.completedQuantity);
    if (finalQty <= 0) throw new BadRequestException("Zero completed quantity");

    const storageWarehouse = await tenantClient.warehouse.findFirst({
      where: {
        warehouseType: "STORAGE" as any,
        locationId: po.plant.locationId,
      },
    });

    const dispatchWarehouse =
      (await tenantClient.warehouse.findFirst({
        where: {
          warehouseType: "DISPATCH" as any,
          locationId: po.plant.locationId,
        },
      })) ||
      storageWarehouse ||
      (await tenantClient.warehouse.findFirst({
        where: { locationId: po.plant.locationId },
      }));

    if (!dispatchWarehouse)
      throw new BadRequestException("No suitable warehouse found");

    const productionCost = await this.calculateProductionCost(tenantClient, po);
    const costPerUnit = finalQty > 0 ? productionCost / finalQty : 0;

    const result = await tenantClient.$transaction(async (tx) => {
      // Create finished goods batch
      const fgBatch = await tx.batch.create({
        data: {
          batchNumber: `FG-${po.orderNumber}-${Date.now().toString().slice(-6)}`,
          productId: po.productId,
          warehouseId: dispatchWarehouse.id,
          quantity: finalQty,
          receivedQuantity: finalQty,
          availableQty: finalQty,
          manufacturingDate: po.actualStartDate || new Date(),
          expiryDate: this.calculateExpiryDate(po.product, po.actualStartDate),
          receivedDate: new Date(),
          status: BatchStatus.ACTIVE,
        },
      });

      // Record finished goods receipt using StockLedgerService
      await this.stockLedgerService.recordMovement(
        tenantClient,
        {
          productId: po.productId,
          warehouseId: dispatchWarehouse.id,
          batchId: fgBatch.id,
          quantity: finalQty,
          movementType: StockTransactionType.IN,
          referenceType: "PRODUCTION_ORDER",
          referenceId: po.id,
          remarks: `Finished goods from PO ${po.orderNumber}`,
          userId: completerId,
          batchNumber: fgBatch.batchNumber,
          expiryDate: fgBatch.expiryDate,
          manufacturingDate: fgBatch.manufacturingDate || undefined,
        },
        tx,
      );

      if (productionCost > 0) {
        await this.financialEventService.recordProductionCost(
          tenantClient,
          {
            amount: productionCost,
            referenceType: "PRODUCTION_ORDER",
            referenceId: po.id,
          },
          tx,
        );
      }

      const updatedPO = await tx.productionOrder.update({
        where: { id: productionOrderId },
        data: {
          status: ProductionOrderStatus.COMPLETED,
          actualEndDate: new Date(),
          finished_at: new Date(),
          actual_cost: productionCost,
          cost_per_unit: costPerUnit,
          completedQuantity: finalQty,
        },
      });

      return { updatedPO, fgBatch };
    });

    return {
      productionOrder: result.updatedPO,
      finishedGoodsBatch: result.fgBatch,
      productionCost,
      costPerUnit,
    };
  }

  private async getOrPopulateMaterials(
    tenantClient: PrismaClient,
    productionOrderId: string,
    order: any,
  ): Promise<any[]> {
    let materials = await tenantClient.productionOrderMaterial.findMany({
      where: { productionOrderId },
      include: { material: true },
    });

    if (materials.length === 0) {
      const activeBOM = await tenantClient.bOM.findFirst({
        where: {
          productId: order.productId,
          tenantId: order.tenantId,
          isActive: true,
          deletedAt: null,
        },
        include: {
          items: true,
        },
      });

      if (activeBOM && activeBOM.items.length > 0) {
        await tenantClient.productionOrderMaterial.createMany({
          data: activeBOM.items.map((item) => ({
            productionOrderId,
            materialId: item.materialId,
            requiredQuantity: item.quantity * (order.quantity || 0),
          })),
        });

        materials = await tenantClient.productionOrderMaterial.findMany({
          where: { productionOrderId },
          include: { material: true },
        });
      }
    }

    return materials;
  }

  private async calculateProductionCost(
    tenantClient: PrismaClient,
    po: any,
  ): Promise<number> {
    const costEvents = await tenantClient.financialEvent.findMany({
      where: {
        referenceId: po.id,
        referenceType: "PRODUCTION_ORDER",
        type: { in: ["COST_PRODUCTION", "COST_PURCHASE"] as any },
      },
    });
    return costEvents.reduce((sum, event) => sum + Number(event.amount), 0);
  }

  private calculateExpiryDate(product: any, manufacturingDate?: Date): Date {
    const mfgDate = manufacturingDate || new Date();
    const expiryDate = new Date(mfgDate);
    expiryDate.setFullYear(expiryDate.getFullYear() + 1);
    return expiryDate;
  }

  private async generateOrderNumber(tenantId: string): Promise<string> {
    const date = new Date();
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const count = await this.productionOrdersRepository.countOrdersInMonth(
      tenantId,
      year,
      month,
    );
    return `PO-${year}${month}-${String(count + 1).padStart(4, "0")}`;
  }

  private isValidStatusTransition(
    currentStatus: any,
    newStatus: ProductionOrderStatus,
  ): boolean {
    const rawCurrent = String(currentStatus);
    const normalizedCurrent =
      rawCurrent === "PENDING"
        ? ProductionOrderStatus.DRAFT
        : (rawCurrent as ProductionOrderStatus);

    const validTransitions: Record<string, ProductionOrderStatus[]> = {
      [ProductionOrderStatus.PENDING]: [
        ProductionOrderStatus.APPROVED,
        ProductionOrderStatus.PLANNED,
        ProductionOrderStatus.CANCELLED,
      ],
      [ProductionOrderStatus.DRAFT]: [
        ProductionOrderStatus.APPROVED,
        ProductionOrderStatus.PLANNED,
        ProductionOrderStatus.CANCELLED,
      ],
      [ProductionOrderStatus.APPROVED]: [
        ProductionOrderStatus.PLANNED,
        ProductionOrderStatus.CANCELLED,
      ],
      [ProductionOrderStatus.PLANNED]: [
        ProductionOrderStatus.IN_PROGRESS,
        ProductionOrderStatus.CANCELLED,
        ProductionOrderStatus.ON_HOLD,
      ],
      [ProductionOrderStatus.IN_PROGRESS]: [
        ProductionOrderStatus.COMPLETED,
        ProductionOrderStatus.CANCELLED,
        ProductionOrderStatus.ON_HOLD,
      ],
      [ProductionOrderStatus.ON_HOLD]: [
        ProductionOrderStatus.PLANNED,
        ProductionOrderStatus.IN_PROGRESS,
        ProductionOrderStatus.CANCELLED,
      ],
      [ProductionOrderStatus.COMPLETED]: [],
      [ProductionOrderStatus.CANCELLED]: [],
    };
    return validTransitions[normalizedCurrent]?.includes(newStatus) ?? false;
  }
}
