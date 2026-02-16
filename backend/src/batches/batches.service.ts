import {
  Injectable,
  Logger,
  BadRequestException,
  NotFoundException,
} from "@nestjs/common";
import { PrismaClient, BatchStatus } from "@prisma/client";
import { FilterBatchesDto } from "./dto/filter-batches.dto";
import { CreateBatchDto } from "./dto/create-batch.dto";
import {
  createPaginatedResponse,
  getPaginationParams,
} from "../common/utils/pagination.helper";
import { StockLedgerService } from "../common/services/stock-ledger.service";

@Injectable()
export class BatchesService {
  private readonly logger = new Logger(BatchesService.name);

  constructor(private readonly stockLedgerService: StockLedgerService) {}

  private getPrisma(tenantClient?: PrismaClient): PrismaClient {
    if (!tenantClient) {
      throw new BadRequestException(
        "Tenant context is required for batch operations",
      );
    }
    return tenantClient;
  }

  /**
   * Generate unique batch number
   */
  private async generateBatchNumber(
    prisma: PrismaClient,
    productId: string,
  ): Promise<string> {
    const product = await prisma.product.findUnique({
      where: { id: productId },
      select: { sku: true },
    });

    const prefix = product?.sku || "BATCH";
    const date = new Date();
    const dateStr = date.toISOString().split("T")[0].replace(/-/g, "");
    const timeStr = date.getTime().toString().slice(-6);

    let batchNumber = `${prefix}-${dateStr}-${timeStr}`;
    let counter = 1;

    // Ensure uniqueness
    while (await prisma.batch.findUnique({ where: { batchNumber } })) {
      batchNumber = `${prefix}-${dateStr}-${timeStr}-${counter}`;
      counter++;
    }

    return batchNumber;
  }

  /**
   * Create a new batch
   */
  async create(
    tenantClient: PrismaClient,
    createDto: CreateBatchDto,
    userId: string,
  ) {
    const prisma = this.getPrisma(tenantClient);

    // Validate product exists
    const product = await prisma.product.findUnique({
      where: { id: createDto.productId },
    });

    if (!product) {
      throw new NotFoundException(
        `Product with ID ${createDto.productId} not found`,
      );
    }

    // Validate warehouse if provided
    if (createDto.warehouseId) {
      const warehouse = await prisma.warehouse.findUnique({
        where: { id: createDto.warehouseId },
      });
      if (!warehouse) {
        throw new NotFoundException(
          `Warehouse with ID ${createDto.warehouseId} not found`,
        );
      }
    }

    // Validate zone if provided
    if (createDto.zoneId) {
      const zone = await prisma.warehouseZone.findUnique({
        where: { id: createDto.zoneId },
      });
      if (!zone) {
        throw new NotFoundException(
          `Zone with ID ${createDto.zoneId} not found`,
        );
      }

      // Validate zone belongs to warehouse if warehouse is provided
      if (createDto.warehouseId && zone.warehouseId !== createDto.warehouseId) {
        throw new BadRequestException(
          "Zone does not belong to the specified warehouse",
        );
      }
    }

    // Generate batch number if not provided
    const batchNumber =
      createDto.batchNumber ||
      (await this.generateBatchNumber(prisma, createDto.productId));

    // Check if batch number already exists
    const existingBatch = await prisma.batch.findUnique({
      where: { batchNumber },
    });

    if (existingBatch) {
      throw new BadRequestException(
        `Batch with number ${batchNumber} already exists`,
      );
    }

    // Create batch and record stock movement
    return tenantClient.$transaction(async (tx) => {
      // Create batch directly
      const batch = await tx.batch.create({
        data: {
          batchNumber,
          productId: createDto.productId,
          warehouseId: createDto.warehouseId || null,
          zoneId: createDto.zoneId || null,
          quantity: createDto.quantity,
          receivedQuantity: createDto.quantity,
          availableQty: createDto.quantity,
          consumedQuantity: 0,
          manufacturingDate: createDto.manufacturingDate
            ? new Date(createDto.manufacturingDate)
            : null,
          expiryDate: createDto.expiryDate
            ? new Date(createDto.expiryDate)
            : null,
          receivedDate: createDto.receivedDate
            ? new Date(createDto.receivedDate)
            : new Date(),
          status: createDto.status || BatchStatus.ACTIVE,
          notes: createDto.notes || null,
        },
        include: {
          product: {
            select: {
              id: true,
              name: true,
              sku: true,
            },
          },
          warehouse: {
            select: {
              id: true,
              name: true,
              code: true,
            },
          },
          zone: {
            select: {
              id: true,
              name: true,
              code: true,
            },
          },
        },
      });

      // Record stock increase via StockLedgerService (ensures proper stock balance updates)
      await this.stockLedgerService.recordMovement(
        tenantClient,
        {
          productId: createDto.productId,
          warehouseId: createDto.warehouseId,
          zoneId: createDto.zoneId,
          batchId: batch.id,
          quantity: createDto.quantity,
          movementType: "ADJUSTMENT" as any, // Manual batch creation
          referenceType: "BATCH",
          referenceId: batch.id,
          remarks: `Manual batch creation: ${batchNumber}`,
          userId,
          batchNumber: batchNumber,
          expiryDate: createDto.expiryDate
            ? new Date(createDto.expiryDate)
            : undefined,
          manufacturingDate: createDto.manufacturingDate
            ? new Date(createDto.manufacturingDate)
            : undefined,
          receivedDate: createDto.receivedDate
            ? new Date(createDto.receivedDate)
            : new Date(),
        },
        tx,
      );

      this.logger.log(
        `Batch created: ${batchNumber} - Product: ${product.name}, Quantity: ${createDto.quantity}`,
      );

      return batch;
    });
  }

  /**
   * Get all batches with filters
   */
  async findAll(tenantClient: PrismaClient, filters: FilterBatchesDto) {
    const prisma = this.getPrisma(tenantClient);
    const page = filters.page || 1;
    const limit = filters.limit || 50;
    const { skip, take } = getPaginationParams(page, limit);

    const where: any = {
      deletedAt: null, // Only non-deleted batches
    };

    // Filter by product
    if (filters.productId) {
      where.productId = filters.productId;
    }

    // Filter by warehouse
    if (filters.warehouseId) {
      where.warehouseId = filters.warehouseId;
    }

    // Filter by zone
    if (filters.zoneId) {
      where.zoneId = filters.zoneId;
    }

    // Filter by status
    if (filters.status) {
      where.status = filters.status;
    }

    // Filter by expiring days
    if (filters.expiringDays) {
      const today = new Date();
      const expiryDate = new Date();
      expiryDate.setDate(today.getDate() + filters.expiringDays);
      where.expiryDate = {
        gte: today,
        lte: expiryDate,
      };
    }

    // Search filter
    if (filters.search) {
      const searchTerm = filters.search.trim();
      where.OR = [
        {
          batchNumber: {
            contains: searchTerm,
            mode: "insensitive",
          },
        },
        {
          product: {
            name: {
              contains: searchTerm,
              mode: "insensitive",
            },
          },
        },
        {
          product: {
            sku: {
              contains: searchTerm,
              mode: "insensitive",
            },
          },
        },
      ];
    }

    // Determine sort order
    const orderBy: any = {};
    if (filters.sortBy) {
      switch (filters.sortBy) {
        case "expiryDate":
          orderBy.expiryDate = filters.sortOrder || "asc";
          break;
        case "batchNumber":
          orderBy.batchNumber = filters.sortOrder || "asc";
          break;
        case "product":
          orderBy.product = {
            name: filters.sortOrder || "asc",
          };
          break;
        case "manufacturingDate":
          orderBy.manufacturingDate = filters.sortOrder || "asc";
          break;
        case "receivedDate":
          orderBy.receivedDate = filters.sortOrder || "asc";
          break;
        default:
          orderBy.receivedDate = "desc"; // Default sort
      }
    } else {
      orderBy.receivedDate = "desc"; // Default sort
    }

    const [items, total] = await Promise.all([
      prisma.batch.findMany({
        where,
        include: {
          product: {
            select: {
              id: true,
              name: true,
              sku: true,
              costPrice: true,
              sellingPrice: true,
            },
          },
          warehouse: {
            select: {
              id: true,
              name: true,
              code: true,
            },
          },
          zone: {
            select: {
              id: true,
              name: true,
              code: true,
            },
          },
        },
        orderBy,
        skip,
        take,
      }),
      prisma.batch.count({ where }),
    ]);

    // Calculate status based on expiry date if not explicitly set
    const itemsWithCalculatedStatus = items.map((item) => {
      let calculatedStatus = item.status;

      // Auto-calculate EXPIRED status if expiry date has passed
      if (
        item.expiryDate &&
        new Date(item.expiryDate) < new Date() &&
        item.status === BatchStatus.ACTIVE
      ) {
        calculatedStatus = BatchStatus.EXPIRED;
      }

      return {
        ...item,
        status: calculatedStatus,
      };
    });

    return createPaginatedResponse(
      itemsWithCalculatedStatus,
      total,
      page,
      limit,
    );
  }

  /**
   * Get batch by ID
   */
  async findOne(tenantClient: PrismaClient, id: string) {
    const prisma = this.getPrisma(tenantClient);

    const batch = await prisma.batch.findUnique({
      where: { id, deletedAt: null },
      include: {
        product: {
          select: {
            id: true,
            name: true,
            sku: true,
            costPrice: true,
            sellingPrice: true,
          },
        },
        warehouse: {
          select: {
            id: true,
            name: true,
            code: true,
          },
        },
        zone: {
          select: {
            id: true,
            name: true,
            code: true,
          },
        },
        stockLedgers: {
          take: 10,
          orderBy: { createdAt: "desc" },
          include: {
            user: {
              select: {
                id: true,
                name: true,
                email: true,
              },
            },
          },
        },
      },
    });

    if (!batch) {
      throw new NotFoundException(`Batch with ID ${id} not found`);
    }

    // Calculate status based on expiry date
    let calculatedStatus = batch.status;
    if (
      batch.expiryDate &&
      new Date(batch.expiryDate) < new Date() &&
      batch.status === BatchStatus.ACTIVE
    ) {
      calculatedStatus = BatchStatus.EXPIRED;
    }

    return {
      ...batch,
      status: calculatedStatus,
    };
  }

  /**
   * Get expiring batches within X days
   */
  async findExpiring(tenantClient: PrismaClient, days: number = 30) {
    const prisma = this.getPrisma(tenantClient);

    const today = new Date();
    const expiryDate = new Date();
    expiryDate.setDate(today.getDate() + days);

    const batches = await prisma.batch.findMany({
      where: {
        deletedAt: null,
        expiryDate: {
          gte: today,
          lte: expiryDate,
        },
        status: {
          in: [BatchStatus.ACTIVE, BatchStatus.QUARANTINE], // Only active or quarantine batches can expire
        },
      },
      include: {
        product: {
          select: {
            id: true,
            name: true,
            sku: true,
          },
        },
        warehouse: {
          select: {
            id: true,
            name: true,
            code: true,
          },
        },
        zone: {
          select: {
            id: true,
            name: true,
            code: true,
          },
        },
      },
      orderBy: {
        expiryDate: "asc", // Sort by expiry date ascending (earliest first)
      },
    });

    return batches;
  }

  /**
   * Update batch
   */
  async update(
    tenantClient: PrismaClient,
    id: string,
    updateData: Partial<{
      status: BatchStatus;
      notes: string;
    }>,
  ) {
    const prisma = this.getPrisma(tenantClient);

    // Check if batch exists
    const existingBatch = await prisma.batch.findUnique({
      where: { id, deletedAt: null },
    });

    if (!existingBatch) {
      throw new NotFoundException(`Batch with ID ${id} not found`);
    }

    // Update batch
    const updatedBatch = await prisma.batch.update({
      where: { id },
      data: {
        ...updateData,
        updatedAt: new Date(),
      },
      include: {
        product: {
          select: {
            id: true,
            name: true,
            sku: true,
          },
        },
        warehouse: {
          select: {
            id: true,
            name: true,
            code: true,
          },
        },
        zone: {
          select: {
            id: true,
            name: true,
            code: true,
          },
        },
      },
    });

    return updatedBatch;
  }
}
