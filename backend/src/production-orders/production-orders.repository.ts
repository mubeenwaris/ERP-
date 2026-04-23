import { Injectable } from "@nestjs/common";
import { MultiTenantPrismaService } from "../prisma/multi-tenant-prisma.service";
import {
  CreateProductionOrderDto,
  UpdateProductionOrderDto,
  ProductionOrderStatus,
} from "./dto/production-order.dto";

@Injectable()
export class ProductionOrdersRepository {
  constructor(private prisma: MultiTenantPrismaService) {}

  async getClient(tenantId: string) {
    return this.prisma.getTenantClient(tenantId);
  }

  async create(
    createDto: CreateProductionOrderDto,
    tenantId: string,
    createdById: string,
  ) {
    const client = await this.getClient(tenantId);
    const {
      materialIds: _materialIds,
      scheduledStartDate,
      scheduledEndDate,
      materials,
      warehouseId: _warehouseId, // Remove warehouseId from root level
      ...rest
    } = createDto as any;

    return client.productionOrder.create({
      data: {
        ...rest,
        // NO warehouseId here - ProductionOrder doesn't have this field
        tenantId,
        createdById,
        status: ProductionOrderStatus.PENDING,
        scheduledStartDate: new Date(scheduledStartDate),
        scheduledEndDate: new Date(scheduledEndDate),
        actualStartDate: null,
        actualEndDate: null,
        actualQuantity: 0,
        completedQuantity: 0,
        scrapQuantity: 0,
        efficiency: 0,
        notes: createDto.notes || null,
        materials: materials
          ? {
              create: materials.map((m: any) => ({
                materialId: m.materialId,
                requiredQuantity: m.requiredQuantity,
                warehouseId: m.warehouseId, // warehouseId goes here in materials
              })),
            }
          : undefined,
      },
      include: {
        product: true,
        plant: true,
        productionLine: true,
        materials: {
          include: {
            material: true,
            warehouse: true, // Include warehouse relation
          },
        },
      },
    });
  }

  async createWithStockDeduction(
    createDto: CreateProductionOrderDto,
    tenantId: string,
    createdById: string,
  ) {
    const client = await this.getClient(tenantId);
    const {
      materialIds: _materialIds,
      scheduledStartDate,
      scheduledEndDate,
      materials,
      warehouseId: _warehouseId, // Remove warehouseId from root level
      ...rest
    } = createDto as any;

    // Use transaction for stock deduction
    return client.$transaction(async (tx) => {
      // Create production order WITHOUT warehouseId at root level
      const order = await tx.productionOrder.create({
        data: {
          ...rest,
          // NO warehouseId here
          tenantId,
          createdById,
          status: ProductionOrderStatus.PENDING,
          scheduledStartDate: new Date(scheduledStartDate),
          scheduledEndDate: new Date(scheduledEndDate),
          actualStartDate: null,
          actualEndDate: null,
          actualQuantity: 0,
          completedQuantity: 0,
          scrapQuantity: 0,
          efficiency: 0,
          notes: createDto.notes || null,
          materials: materials
            ? {
                create: materials.map((m: any) => ({
                  materialId: m.materialId,
                  requiredQuantity: m.requiredQuantity,
                  warehouseId: m.warehouseId, // warehouseId goes here
                })),
              }
            : undefined,
        },
        include: {
          product: true,
          plant: true,
          productionLine: true,
          materials: {
            include: {
              material: true,
              warehouse: true,
            },
          },
        },
      });

      // Deduct stock for each material
      if (materials) {
        for (const material of materials) {
          // Check stock balance
          const stockBalance = await tx.warehouseStockBalance.findFirst({
            where: {
              warehouseId: material.warehouseId,
              productId: material.materialId,
              zoneId: null,
              batchId: null,
            },
          });

          if (!stockBalance || stockBalance.quantity < material.requiredQuantity) {
            throw new Error(
              `Insufficient stock for material ${material.materialId} in warehouse ${material.warehouseId}. Available: ${stockBalance?.quantity || 0}, Required: ${material.requiredQuantity}`,
            );
          }

          // Deduct stock
          await tx.warehouseStockBalance.update({
            where: {
              id: stockBalance.id,
            },
            data: {
              quantity: {
                decrement: material.requiredQuantity,
              },
            },
          });

          // Create stock ledger entry
          await tx.stockLedger.create({
            data: {
              productId: material.materialId,
              warehouseId: material.warehouseId,
              quantity: -material.requiredQuantity, // Negative for deduction
              transactionType: "OUT", // Use correct enum value
              referenceId: order.id,
              referenceType: "PRODUCTION_ORDER",
              createdById: createdById,
              remarks: `Material deducted for production order ${order.orderNumber}`,
              createdAt: new Date(),
            },
          });
        }
      }

      return order;
    });
  }

  async findAll(tenantId: string, filters: any = {}) {
    const client = await this.getClient(tenantId);
    const where = {
      tenantId,
      ...(filters.status && { status: filters.status }),
      ...(filters.plantId && { plantId: filters.plantId }),
      ...(filters.startDate && {
        scheduledStartDate: {
          gte: new Date(filters.startDate),
        },
      }),
      ...(filters.endDate && {
        scheduledEndDate: {
          lte: new Date(filters.endDate),
        },
      }),
    };

    const [orders, total] = await Promise.all([
      client.productionOrder.findMany({
        where,
        include: {
          product: true,
          plant: true,
          productionLine: true,
          materials: {
            include: {
              material: true,
                          },
          },
        },
        orderBy: {
          createdAt: "desc",
        },
        skip: filters.page
          ? (parseInt(filters.page) - 1) * parseInt(filters.limit || "10")
          : 0,
        take: parseInt(filters.limit || "10"),
      }),
      client.productionOrder.count({ where }),
    ]);

    return { orders, total };
  }

  async findOne(id: string, tenantId: string) {
    const client = await this.getClient(tenantId);
    return client.productionOrder.findFirst({
      where: { id, tenantId },
      include: {
        product: true,
        plant: true,
        productionLine: true,
        materials: {
          include: {
            material: true,
                      },
        },
        auditLogs: {
          orderBy: {
            timestamp: "desc",
          },
        },
      },
    });
  }

  async update(
    id: string,
    updateDto: UpdateProductionOrderDto,
    tenantId: string,
  ) {
    const client = await this.getClient(tenantId);
    const updateData: any = { ...updateDto };
    if (updateDto.scheduledStartDate) {
      updateData.scheduledStartDate = new Date(updateDto.scheduledStartDate);
    }
    if (updateDto.scheduledEndDate) {
      updateData.scheduledEndDate = new Date(updateDto.scheduledEndDate);
    }
    return client.productionOrder.update({
      where: { id, tenantId },
      data: updateData,
      include: {
        product: true,
        plant: true,
        productionLine: true,
        materials: {
          include: {
            material: true,
                      },
        },
      },
    });
  }

  async remove(id: string, tenantId: string) {
    const client = await this.getClient(tenantId);
    return client.productionOrder.delete({
      where: { id, tenantId },
    });
  }

  async updateStatus(
    id: string,
    status: ProductionOrderStatus,
    tenantId: string,
  ) {
    const client = await this.getClient(tenantId);
    const updateData: any = { status };

    if (status === ProductionOrderStatus.IN_PROGRESS) {
      updateData.actualStartDate = new Date();
    } else if (status === ProductionOrderStatus.COMPLETED) {
      updateData.actualEndDate = new Date();
    }

    return client.productionOrder.update({
      where: { id, tenantId },
      data: updateData,
    });
  }

  async getProductionStats(tenantId: string, plantId?: string) {
    const client = await this.getClient(tenantId);
    const where = {
      tenantId,
      ...(plantId && { plantId }),
    };

    const [
      totalOrders,
      pendingOrders,
      inProgressOrders,
      completedOrders,
      cancelledOrders,
    ] = await Promise.all([
      client.productionOrder.count({ where }),
      client.productionOrder.count({
        where: { ...where, status: ProductionOrderStatus.PENDING },
      }),
      client.productionOrder.count({
        where: { ...where, status: ProductionOrderStatus.IN_PROGRESS },
      }),
      client.productionOrder.count({
        where: { ...where, status: ProductionOrderStatus.COMPLETED },
      }),
      client.productionOrder.count({
        where: { ...where, status: ProductionOrderStatus.CANCELLED },
      }),
    ]);

    return {
      totalOrders,
      pendingOrders,
      inProgressOrders,
      completedOrders,
      cancelledOrders,
      completionRate:
        totalOrders > 0 ? (completedOrders / totalOrders) * 100 : 0,
    };
  }

  async validatePlant(plantId: string, tenantId: string) {
    const client = await this.getClient(tenantId);
    return client.plant.findFirst({
      where: { id: plantId, isActive: true },
    });
  }

  async validateProduct(productId: string, tenantId: string) {
    const client = await this.getClient(tenantId);
    return client.product.findFirst({
      where: { id: productId, isActive: true },
    });
  }

  async validateProductionLine(
    productionLineId: string,
    tenantId: string,
    plantId: string,
  ) {
    const client = await this.getClient(tenantId);
    return client.productionLine.findFirst({
      where: {
        id: productionLineId,
        tenantId,
        plantId,
        isActive: true,
      },
    });
  }

  async countOrdersInMonth(tenantId: string, year: number, month: string) {
    const client = await this.getClient(tenantId);
    const startDate = new Date(`${year}-${month}-01`);
    const endDate = new Date(year, parseInt(month), 0);

    return client.productionOrder.count({
      where: {
        tenantId,
        createdAt: {
          gte: startDate,
          lte: endDate,
        },
      },
    });
  }
}
