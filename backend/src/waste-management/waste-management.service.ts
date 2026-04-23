import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from "@nestjs/common";
import { WasteManagementRepository } from "./waste-management.repository";
import {
  CreateWasteManagementDto,
  UpdateWasteManagementDto,
} from "./dto/waste-management.dto";
import { PrismaClient } from "@prisma/client";
import { StockLedgerService } from "../common/services/stock-ledger.service";
import { FinancialEventService } from "../common/services/financial-event.service";
import { StockTransactionType, FinancialEventType } from "@prisma/client";

@Injectable()
export class WasteManagementService {
  constructor(
    private readonly wasteManagementRepository: WasteManagementRepository,
    private readonly stockLedgerService: StockLedgerService,
    private readonly financialEventService: FinancialEventService,
  ) {}

  async create(
    tenantClient: PrismaClient,
    createDto: CreateWasteManagementDto,
    tenantId: string,
    userId?: string,
  ) {
    // Validate product exists
    const product = await tenantClient.product.findFirst({
      where: {
        id: createDto.productId,
        deletedAt: null,
      },
    });

    if (!product) {
      throw new NotFoundException("Product not found");
    }

    // Validate batch if provided
    if (createDto.batchId) {
      const batch = await tenantClient.batch.findFirst({
        where: {
          id: createDto.batchId,
          deletedAt: null,
        },
      });

      if (!batch) {
        throw new NotFoundException("Batch not found");
      }
    }

    // Generate waste number if not provided
    if (!createDto.wasteNumber) {
      createDto.wasteNumber = await this.generateWasteNumber(
        tenantClient,
        tenantId,
      );
    }

    // Calculate cost if not provided
    if (!createDto.cost) {
      const costPrice = Number(product.costPrice || 0);
      createDto.cost = costPrice * createDto.quantity;
    }

    // Create waste record in transaction
    const waste = await tenantClient.$transaction(async (tx) => {
      const wasteRecord = await tx.wasteManagement.create({
        data: {
          wasteNumber: createDto.wasteNumber!,
          wasteType: createDto.wasteType,
          productId: createDto.productId,
          batchId: createDto.batchId,
          quantity: createDto.quantity,
          cost: createDto.cost!,
          reason: createDto.reason,
          sourceType: createDto.sourceType,
          sourceId: createDto.sourceId,
          plantId: createDto.plantId,
          warehouseId: createDto.warehouseId,
          tenantId,
          createdById: userId,
        },
        include: {
          product: true,
          batch: true,
          plant: true,
          warehouse: true,
        },
      });

      // Update stock (decrease)
      await this.stockLedgerService.recordMovement(
        tenantClient,
        {
          productId: createDto.productId,
          warehouseId: createDto.warehouseId, // Pass warehouseId to check stock in correct warehouse
          quantity: -createDto.quantity, // Negative to decrease stock
          movementType: StockTransactionType.OUT,
          referenceType: "WASTE",
          referenceId: wasteRecord.id,
          remarks: `Waste - ${createDto.reason}`,
          userId: userId || "",
        },
        tx,
      );

      // Record financial event (COST_WASTE)
      await this.financialEventService.recordWasteCost(
        tenantClient,
        {
          amount: createDto.cost!,
          productId: createDto.productId,
          referenceType: "WASTE",
          referenceId: wasteRecord.id,
        },
        tx,
      );

      return wasteRecord;
    });

    return waste;
  }

  async findAll(tenantClient: PrismaClient, tenantId: string, filters: any) {
    return this.wasteManagementRepository.findAll(
      tenantClient,
      tenantId,
      filters,
    );
  }

  async findOne(tenantClient: PrismaClient, id: string, tenantId: string) {
    const waste = await this.wasteManagementRepository.findOne(
      tenantClient,
      id,
      tenantId,
    );
    if (!waste) {
      throw new NotFoundException("Waste record not found");
    }
    return waste;
  }

  async update(
    tenantClient: PrismaClient,
    id: string,
    updateDto: UpdateWasteManagementDto,
    tenantId: string,
  ) {
    await this.findOne(tenantClient, id, tenantId);
    return this.wasteManagementRepository.update(
      tenantClient,
      id,
      updateDto,
      tenantId,
    );
  }

  async remove(tenantClient: PrismaClient, id: string, tenantId: string) {
    await this.findOne(tenantClient, id, tenantId);
    return this.wasteManagementRepository.remove(tenantClient, id, tenantId);
  }

  private async generateWasteNumber(
    tenantClient: PrismaClient,
    tenantId: string,
  ): Promise<string> {
    const date = new Date();
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");

    const count = await tenantClient.wasteManagement.count({
      where: {
        tenantId,
        createdAt: {
          gte: new Date(year, date.getMonth(), 1),
          lt: new Date(year, date.getMonth() + 1, 1),
        },
      },
    });

    return `WASTE-${year}${month}-${String(count + 1).padStart(4, "0")}`;
  }
}
