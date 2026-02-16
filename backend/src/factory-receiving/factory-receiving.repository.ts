import { Injectable } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { PrismaClient, Prisma } from "@prisma/client";
import {
  CreateFactoryReceivingDto,
  UpdateFactoryReceivingDto,
  ReceivingStatus,
} from "./dto/factory-receiving.dto";

@Injectable()
export class FactoryReceivingRepository {
  constructor(private prisma: PrismaService) {}

  async create(createDto: CreateFactoryReceivingDto, tenantId: string) {
    return this.prisma.factoryReceiving.create({
      data: {
        ...createDto,
        tenantId,
        status: ReceivingStatus.PENDING,
        notes: createDto.notes || null,
        vehicleDetails: createDto.vehicleDetails || null,
        deliveryNoteNumber: createDto.deliveryNoteNumber || null,
        items: {
          create: createDto.items.map((item) => ({
            materialId: item.materialId,
            expectedQuantity: item.expectedQuantity,
            receivedQuantity: item.receivedQuantity,
            batchNumber: (item as any).batchNumber || null,
            expiryDate: item.expiryDate ? new Date(item.expiryDate) : null,
            specifications: (item as any).specifications || null,
          })),
        },
      },
      include: {
        warehouse: true,
        purchaseOrder: true,
        materialTransfer: true,
        supplier: true,
        receivedBy: true,
        inspectedBy: true,
        approvedBy: true,
        completedBy: true,
        items: {
          include: {
            material: true,
            qualityInspections: true,
          },
        },
      },
    });
  }

  async findAll(tenantId: string, filters: any = {}) {
    const where = {
      tenantId,
      ...(filters.status && { status: filters.status }),
      ...(filters.receivingType && { receivingType: filters.receivingType }),
      ...(filters.warehouseId && { warehouseId: filters.warehouseId }),
      ...(filters.supplierId && { supplierId: filters.supplierId }),
      ...(filters.startDate && {
        receivedDate: {
          gte: new Date(filters.startDate),
        },
      }),
      ...(filters.endDate && {
        receivedDate: {
          lte: new Date(filters.endDate),
        },
      }),
    };

    // Debug logging
    if (filters.status) {
      console.log(
        `[FactoryReceivingRepository] findAll - Filtering by status: ${filters.status}, tenantId: ${tenantId}`,
      );
      console.log(
        `[FactoryReceivingRepository] findAll - Where clause:`,
        JSON.stringify(where, null, 2),
      );
    }

    const [receivings, total] = await Promise.all([
      this.prisma.factoryReceiving.findMany({
        where,
        include: {
          warehouse: true,
          purchaseOrder: true,
          materialTransfer: true,
          supplier: true,
          receivedBy: true,
          inspectedBy: true,
          approvedBy: true,
          completedBy: true,
          items: {
            include: {
              material: true,
              qualityInspections: true,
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
      this.prisma.factoryReceiving.count({ where }),
    ]);

    // Debug logging
    if (filters.status) {
      console.log(
        `[FactoryReceivingRepository] findAll - Found ${receivings.length} receivings with status ${filters.status}, total: ${total}`,
      );
      if (receivings.length > 0) {
        console.log(
          `[FactoryReceivingRepository] findAll - Sample receiving statuses:`,
          receivings.map((r) => ({ id: r.id, status: r.status })),
        );
      }
    }

    return { receivings, total };
  }

  async findOne(id: string, tenantId: string) {
    return this.prisma.factoryReceiving.findFirst({
      where: { id, tenantId },
      include: {
        warehouse: true,
        purchaseOrder: true,
        materialTransfer: true,
        supplier: true,
        receivedBy: true,
        inspectedBy: true,
        approvedBy: true,
        completedBy: true,
        items: {
          include: {
            material: true,
            qualityInspections: {
              include: {
                inspectedBy: true,
              },
            },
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
    tenantClient: PrismaClient | Prisma.TransactionClient,
    id: string,
    updateDto: UpdateFactoryReceivingDto,
    tenantId: string,
  ) {
    return tenantClient.factoryReceiving.update({
      where: { id, tenantId },
      data: updateDto,
      include: {
        warehouse: true,
        purchaseOrder: true,
        materialTransfer: true,
        supplier: true,
        receivedBy: true,
        inspectedBy: true,
        approvedBy: true,
        completedBy: true,
        items: {
          include: {
            material: true,
            qualityInspections: true,
          },
        },
      },
    });
  }

  async remove(
    tenantClient: PrismaClient | Prisma.TransactionClient,
    id: string,
    tenantId: string,
  ) {
    return tenantClient.factoryReceiving.delete({
      where: { id, tenantId },
    });
  }

  async updateStatus(
    tenantClient: PrismaClient | Prisma.TransactionClient,
    id: string,
    status: ReceivingStatus,
    tenantId: string,
    userId?: string,
    comments?: string,
  ) {
    const updateData: any = { status };

    if (status === ReceivingStatus.INSPECTING) {
      updateData.inspectionDate = new Date();
      updateData.inspectedById = userId;
      updateData.inspectionComments = comments;
    } else if (status === ReceivingStatus.APPROVED) {
      updateData.approvedDate = new Date();
      updateData.approvedById = userId;
      updateData.approvalComments = comments;
    } else if (status === ReceivingStatus.COMPLETED) {
      updateData.completedDate = new Date();
      updateData.completedById = userId;
    }

    return tenantClient.factoryReceiving.update({
      where: { id, tenantId },
      data: updateData,
    });
  }

  async updateItem(
    tenantClient: PrismaClient | Prisma.TransactionClient,
    id: string,
    updateDto: any,
    tenantId: string,
  ) {
    return tenantClient.factoryReceivingItem.update({
      where: { id },
      data: updateDto,
      include: {
        material: true,
        factoryReceiving: true,
        qualityInspections: true,
      },
    });
  }

  async createQualityInspection(
    prismaClient: PrismaClient,
    createDto: any,
    tenantId: string,
  ) {
    // Extract ONLY the fields we need - do NOT spread createDto
    const receivingItemId = createDto.receivingItemId;
    const inspectedById = createDto.inspectedById;
    const inspectionType = createDto.inspectionType;
    const qualityStatus = createDto.qualityStatus;
    const results = createDto.results;
    const notes = createDto.notes;
    const observations = createDto.observations;

    if (!receivingItemId) {
      throw new Error("receivingItemId is required");
    }

    // Verify the receiving item exists
    const receivingItem = await prismaClient.factoryReceivingItem.findUnique({
      where: { id: receivingItemId },
      select: { id: true },
    });

    if (!receivingItem) {
      throw new Error(`Factory receiving item not found: ${receivingItemId}`);
    }

    // Check for existing inspection to prevent duplicates
    const existingInspection = await prismaClient.qualityInspection.findFirst({
      where: {
        factoryReceivingItemId: receivingItemId,
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    if (existingInspection) {
      throw new Error(
        `Quality inspection already exists for receiving item ${receivingItemId}`,
      );
    }

    // CRITICAL: Construct data object with ONLY relation syntax
    // DO NOT include receivingItemId, inspectedById, or factoryReceivingItemId directly
    // These fields MUST ONLY be used via connect syntax
    const createData: Prisma.QualityInspectionCreateInput = {
      // REQUIRED relation - use connect syntax
      factoryReceivingItem: {
        connect: {
          id: receivingItemId,
        },
      },
      // Direct fields
      inspectionType: inspectionType || "VISUAL",
      qualityStatus,
      results: results || qualityStatus,
      inspectedDate: new Date(),
      observations: Array.isArray(observations)
        ? observations
        : observations
          ? [observations]
          : [],
    };

    // OPTIONAL relation - use connect syntax if provided
    if (inspectedById) {
      createData.inspectedBy = {
        connect: {
          id: inspectedById,
        },
      };
    }

    // Optional direct field
    if (notes) {
      createData.notes = notes;
    }

    try {
      // CRITICAL: Final verification - ensure NO invalid fields are present
      // This is a safety check to catch any accidental field leakage
      const dataKeys = Object.keys(createData);
      const invalidFields = [
        "receivingItemId",
        "factoryReceivingItemId",
        "inspectedById",
      ];
      const foundInvalidFields = invalidFields.filter((field) =>
        dataKeys.includes(field),
      );

      if (foundInvalidFields.length > 0) {
        throw new Error(
          `Invalid state: Found invalid fields in createData: ${foundInvalidFields.join(", ")}. ` +
            `These fields must ONLY be used via relation connect syntax, not directly in data object.`,
        );
      }

      // Verify required relation is present
      if (
        !createData.factoryReceivingItem ||
        !createData.factoryReceivingItem.connect
      ) {
        throw new Error(
          "Invalid state: factoryReceivingItem relation with connect is required.",
        );
      }

      // CRITICAL: Create a completely fresh object to ensure no field leakage
      // Do NOT use createData directly - reconstruct it to be absolutely sure
      const finalData: Prisma.QualityInspectionCreateInput = {
        factoryReceivingItem: {
          connect: {
            id: receivingItemId,
          },
        },
        inspectionType: inspectionType || "VISUAL",
        qualityStatus,
        results: results || qualityStatus,
        inspectedDate: new Date(),
        observations: Array.isArray(observations)
          ? observations
          : observations
            ? [observations]
            : [],
      };

      // Add optional inspectedBy relation if provided
      if (inspectedById) {
        finalData.inspectedBy = {
          connect: {
            id: inspectedById,
          },
        };
      }

      // Add optional notes if provided
      if (notes) {
        finalData.notes = notes;
      }

      // CRITICAL: Final check - ensure NO invalid fields
      const finalKeys = Object.keys(finalData);
      if (
        finalKeys.includes("receivingItemId") ||
        finalKeys.includes("factoryReceivingItemId") ||
        finalKeys.includes("inspectedById")
      ) {
        throw new Error(
          "CRITICAL: Invalid fields found in finalData. This should never happen.",
        );
      }

      // CRITICAL: Log the exact data being sent to Prisma for debugging
      console.log("[QualityInspection] Final data object keys:", finalKeys);
      console.log(
        "[QualityInspection] factoryReceivingItem:",
        JSON.stringify(finalData.factoryReceivingItem, null, 2),
      );
      console.log(
        "[QualityInspection] inspectedBy:",
        finalData.inspectedBy
          ? JSON.stringify(finalData.inspectedBy, null, 2)
          : "undefined",
      );
      console.log("[QualityInspection] Full finalData (excluding relations):", {
        inspectionType: finalData.inspectionType,
        qualityStatus: finalData.qualityStatus,
        results: finalData.results,
        inspectedDate: finalData.inspectedDate,
        observations: finalData.observations,
        notes: finalData.notes,
      });

      // Create the quality inspection using the tenant-scoped Prisma client
      // Use the freshly constructed finalData object
      return await prismaClient.qualityInspection.create({
        data: finalData,
        include: {
          factoryReceivingItem: {
            include: {
              material: true,
              factoryReceiving: true,
            },
          },
          inspectedBy: true,
        },
      });
    } catch (error: any) {
      // Transform Prisma errors to domain errors
      if (error.code === "P2002") {
        throw new Error(
          "Quality inspection already exists for this receiving item",
        );
      }
      if (error.code === "P2003") {
        throw new Error("Invalid receiving item or inspector reference");
      }
      // Re-throw domain errors as-is, wrap Prisma errors
      if (error.message && !error.code) {
        throw error;
      }
      throw new Error(
        `Failed to create quality inspection: ${error.message || "Unknown error"}`,
      );
    }
  }

  async getFactoryReceivingStats(tenantId: string, warehouseId?: string) {
    const where: any = { tenantId };

    if (warehouseId) {
      where.warehouseId = warehouseId;
    }

    const [
      totalReceivings,
      pendingReceivings,
      inspectingReceivings,
      approvedReceivings,
      rejectedReceivings,
      quarantineReceivings,
      completedReceivings,
    ] = await Promise.all([
      this.prisma.factoryReceiving.count({ where }),
      this.prisma.factoryReceiving.count({
        where: { ...where, status: ReceivingStatus.PENDING },
      }),
      this.prisma.factoryReceiving.count({
        where: { ...where, status: ReceivingStatus.INSPECTING },
      }),
      this.prisma.factoryReceiving.count({
        where: { ...where, status: ReceivingStatus.APPROVED },
      }),
      this.prisma.factoryReceiving.count({
        where: { ...where, status: ReceivingStatus.REJECTED },
      }),
      this.prisma.factoryReceiving.count({
        where: { ...where, status: ReceivingStatus.QUARANTINE },
      }),
      this.prisma.factoryReceiving.count({
        where: { ...where, status: ReceivingStatus.COMPLETED },
      }),
    ]);

    return {
      totalReceivings,
      pendingReceivings,
      inspectingReceivings,
      approvedReceivings,
      rejectedReceivings,
      quarantineReceivings,
      completedReceivings,
      completionRate:
        totalReceivings > 0 ? (completedReceivings / totalReceivings) * 100 : 0,
    };
  }

  async validateWarehouse(warehouseId: string, tenantId: string) {
    return this.prisma.warehouse.findFirst({
      where: { id: warehouseId, isActive: true },
    });
  }

  async validatePurchaseOrder(purchaseOrderId: string, tenantId: string) {
    return this.prisma.purchaseOrder.findFirst({
      where: { id: purchaseOrderId },
    });
  }

  async validateMaterialTransfer(materialTransferId: string, tenantId: string) {
    return this.prisma.materialTransfer.findFirst({
      where: { id: materialTransferId, tenantId },
    });
  }

  async validateSupplier(supplierId: string, tenantId: string) {
    return this.prisma.supplier.findFirst({
      where: { id: supplierId },
    });
  }

  async validateUser(userId: string, tenantId: string) {
    return this.prisma.user.findFirst({
      where: { id: userId },
    });
  }

  async validateMaterial(materialId: string, tenantId: string) {
    return this.prisma.product.findFirst({
      where: { id: materialId, isActive: true },
    });
  }

  async countReceivingsInMonth(tenantId: string, year: number, month: string) {
    const startDate = new Date(`${year}-${month}-01`);
    const endDate = new Date(year, parseInt(month), 0);

    return this.prisma.factoryReceiving.count({
      where: {
        tenantId,
        createdAt: {
          gte: startDate,
          lte: endDate,
        },
      },
    });
  }

  async getPendingInspections(tenantId: string) {
    return this.prisma.factoryReceiving.findMany({
      where: {
        tenantId,
        status: ReceivingStatus.PENDING,
      },
      include: {
        items: {
          include: {
            material: true,
          },
        },
        supplier: true,
        warehouse: true,
      },
      orderBy: {
        receivedDate: "asc",
      },
    });
  }
}
