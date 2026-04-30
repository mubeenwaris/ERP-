import { Injectable } from "@nestjs/common";
import { PrismaClient } from "@prisma/client";

@Injectable()
export class BOMRepository {
  async create(
    tenantClient: PrismaClient,
    data: {
      bomNumber: string;
      productId: string;
      version: string;
      name: string;
      description?: string;
      isActive: boolean;
      tenantId: string;
      createdById?: string;
      items: Array<{
        materialId: string;
        quantity: number;
        unit?: string;
        notes?: string;
      }>;
    },
  ) {
    return tenantClient.bOM.create({
      data: {
        bomNumber: data.bomNumber,
        productId: data.productId,
        version: data.version,
        name: data.name,
        description: data.description,
        isActive: data.isActive,
        tenantId: data.tenantId,
        createdById: data.createdById,
        items: {
          create: data.items,
        },
      },
      include: {
        product: true,
        items: {
          include: {
            material: true,
          },
        },
      },
    });
  }

  async findAll(tenantClient: PrismaClient, tenantId: string, filters: any) {
    const where: any = {
      tenantId,
    };

    // Map high-level status filter to underlying isActive/deletedAt flags.
    // Frontend uses: DRAFT | ACTIVE | ARCHIVED
    const status = filters.status as string | undefined;
    const rawIsActive = filters.isActive;

    if (status === "ARCHIVED") {
      // Obsolete / archived → any soft-deleted BOMs
      where.deletedAt = { not: null };
    } else {
      // Default to non-archived records
      where.deletedAt = null;

      // Determine isActive value: prioritize explicit isActive, then status mapping
      let isActiveValue: boolean | undefined = undefined;

      if (rawIsActive !== undefined && rawIsActive !== null) {
        // Query params come as strings; normalise to boolean.
        const strValue = String(rawIsActive).toLowerCase();
        isActiveValue =
          strValue === "true" || strValue === "1" || rawIsActive === true;
      } else if (status === "ACTIVE") {
        isActiveValue = true;
      } else if (status === "DRAFT") {
        // Draft = not active, not archived
        isActiveValue = false;
      }

      // Only set isActive if we have a value
      if (isActiveValue !== undefined) {
        where.isActive = isActiveValue;
      }
    }

    if (filters.productId) {
      where.productId = filters.productId;
    }

    const page = parseInt(filters.page || "1");
    const limit = parseInt(filters.limit || "10");
    const skip = (page - 1) * limit;

    const [data, total] = await Promise.all([
      tenantClient.bOM.findMany({
        where,
        include: {
          product: true,
          items: {
            include: {
              material: true,
            },
          },
        },
        orderBy: {
          createdAt: "desc",
        },
        skip,
        take: limit,
      }),
      tenantClient.bOM.count({ where }),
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
    return tenantClient.bOM.findFirst({
      where: {
        id,
        tenantId,
      },
      include: {
        product: true,
        items: {
          include: {
            material: true,
          },
        },
      },
    });
  }

  async findByProductAndVersion(
    tenantClient: PrismaClient,
    productId: string,
    version: string,
    tenantId: string,
  ) {
    return tenantClient.bOM.findFirst({
      where: {
        productId,
        version,
        tenantId,
        deletedAt: null,
      },
      include: {
        product: true,
        items: {
          include: {
            material: true,
          },
        },
      },
    });
  }

  async update(
    tenantClient: PrismaClient,
    id: string,
    data: any,
    tenantId: string,
  ) {
    return tenantClient.bOM.update({
      where: {
        id,
        tenantId,
      },
      data,
      include: {
        product: true,
        items: {
          include: {
            material: true,
          },
        },
      },
    });
  }

  async remove(tenantClient: PrismaClient, id: string, tenantId: string) {
    return tenantClient.bOM.update({
      where: {
        id,
        tenantId,
      },
      data: {
        deletedAt: new Date(),
        isActive: false,
      },
    });
  }

  async hardDelete(tenantClient: PrismaClient, id: string, tenantId: string) {
    return tenantClient.bOM.delete({
      where: {
        id,
        tenantId,
      },
    });
  }

  async validateBOMForProduction(
    tenantClient: PrismaClient,
    productId: string,
    tenantId: string,
  ) {
    const activeBOM = await tenantClient.bOM.findFirst({
      where: {
        productId,
        tenantId,
        isActive: true,
        deletedAt: null,
      },
      include: {
        items: {
          include: {
            material: true,
          },
        },
      },
    });

    if (!activeBOM) {
      return { valid: false, error: "No active BOM found for this product" };
    }

    if (!activeBOM.items || activeBOM.items.length === 0) {
      return { valid: false, error: "BOM has no items" };
    }

    // Validate all materials exist and are active
    for (const item of activeBOM.items) {
      if (!item.material || !item.material.isActive) {
        return {
          valid: false,
          error: `Material ${item.material?.name || item.materialId} is not active`,
        };
      }
    }

    return { valid: true, bom: activeBOM };
  }
}
