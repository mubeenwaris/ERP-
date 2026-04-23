import { Injectable } from "@nestjs/common";
import { PrismaClient } from "@prisma/client";

@Injectable()
export class WasteManagementRepository {
  async create(
    tenantClient: PrismaClient,
    data: {
      wasteNumber: string;
      wasteType: string;
      productId: string;
      batchId?: string;
      quantity: number;
      cost: number;
      reason: string;
      sourceType: string;
      sourceId?: string;
      plantId?: string;
      warehouseId?: string;
      tenantId: string;
      createdById?: string;
    },
  ) {
    return tenantClient.wasteManagement.create({
      data: {
        wasteNumber: data.wasteNumber,
        wasteType: data.wasteType as any,
        productId: data.productId,
        batchId: data.batchId,
        quantity: data.quantity,
        cost: data.cost,
        reason: data.reason,
        sourceType: data.sourceType as any,
        sourceId: data.sourceId,
        plantId: data.plantId,
        warehouseId: data.warehouseId,
        tenantId: data.tenantId,
        createdById: data.createdById,
      },
      include: {
        product: true,
        batch: true,
        plant: true,
        warehouse: true,
      },
    });
  }

  async findAll(tenantClient: PrismaClient, tenantId: string, filters: any) {
    const where: any = {
      tenantId,
      deletedAt: null,
    };

    if (filters.wasteType) {
      where.wasteType = filters.wasteType;
    }

    if (filters.productId) {
      where.productId = filters.productId;
    }

    if (filters.plantId) {
      where.plantId = filters.plantId;
    }

    if (filters.warehouseId) {
      where.warehouseId = filters.warehouseId;
    }

    if (filters.sourceType) {
      where.sourceType = filters.sourceType;
    }

    if (filters.startDate || filters.endDate) {
      where.createdAt = {};
      if (filters.startDate) where.createdAt.gte = new Date(filters.startDate);
      if (filters.endDate) where.createdAt.lte = new Date(filters.endDate);
    }

    const page = parseInt(filters.page || "1");
    const limit = parseInt(filters.limit || "10");
    const skip = (page - 1) * limit;

    const [data, total] = await Promise.all([
      tenantClient.wasteManagement.findMany({
        where,
        include: {
          product: true,
          batch: true,
          plant: true,
          warehouse: true,
        },
        orderBy: {
          createdAt: "desc",
        },
        skip,
        take: limit,
      }),
      tenantClient.wasteManagement.count({ where }),
    ]);

    return {
      data,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async findOne(tenantClient: PrismaClient, id: string, tenantId: string) {
    return tenantClient.wasteManagement.findFirst({
      where: {
        id,
        tenantId,
        deletedAt: null,
      },
      include: {
        product: true,
        batch: true,
        plant: true,
        warehouse: true,
      },
    });
  }

  async update(
    tenantClient: PrismaClient,
    id: string,
    data: any,
    tenantId: string,
  ) {
    return tenantClient.wasteManagement.update({
      where: {
        id,
        tenantId,
      },
      data,
      include: {
        product: true,
        batch: true,
        plant: true,
        warehouse: true,
      },
    });
  }

  async remove(tenantClient: PrismaClient, id: string, tenantId: string) {
    return tenantClient.wasteManagement.update({
      where: {
        id,
        tenantId,
      },
      data: {
        deletedAt: new Date(),
      },
    });
  }
}
