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
      sourceWarehouseId: _sourceWarehouseId, // Explicitly exclude - Prisma doesn't accept this
      ...rest
    } = createDto as any;

    // Remove sourceWarehouseId from rest if it somehow got through
    const { sourceWarehouseId: _, ...cleanRest } = rest as any;
    
    return client.productionOrder.create({
      data: {
        ...cleanRest,
        // Explicitly map warehouseId (even if DTO had sourceWarehouseId, we use warehouseId)
        warehouseId: createDto.warehouseId || null,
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
                warehouseId:
                  m.warehouseId || createDto.warehouseId || null,
              })),
            }
          : undefined,
      } as any,
      include: {
        product: true,
        plant: true,
        productionLine: true,
        materials: {
          include: {
            material: true,
            warehouse: true,
            batch: true,
          },
        },
      },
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
              warehouse: true,
              batch: true,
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
            warehouse: true,
            batch: true,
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
            warehouse: true,
            batch: true,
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
