import {
  Injectable,
  NotFoundException,
  BadRequestException,
  Logger,
} from "@nestjs/common";
import { FactoryReceivingRepository } from "./factory-receiving.repository";
import {
  CreateFactoryReceivingDto,
  UpdateFactoryReceivingDto,
  ReceivingStatus,
} from "./dto/factory-receiving.dto";
import { AuditService } from "../audit/audit.service";
import { StockLedgerService } from "../common/services/stock-ledger.service";
import { PrismaClient, StockTransactionType } from "@prisma/client";

@Injectable()
export class FactoryReceivingService {
  private readonly logger = new Logger(FactoryReceivingService.name);

  constructor(
    private readonly factoryReceivingRepository: FactoryReceivingRepository,
    private readonly auditService: AuditService,
    private readonly stockLedgerService: StockLedgerService,
  ) {}

  async create(
    tenantClient: PrismaClient,
    createDto: CreateFactoryReceivingDto,
    tenantId: string,
    userId: string,
  ) {
    // Validate warehouse exists and belongs to tenant
    const warehouse = await this.factoryReceivingRepository.validateWarehouse(
      createDto.warehouseId,
      tenantId,
    );
    if (!warehouse) {
      throw new BadRequestException(
        "Warehouse not found or does not belong to tenant",
      );
    }

    // Validate purchase order if provided
    if (createDto.purchaseOrderId) {
      const purchaseOrder =
        await this.factoryReceivingRepository.validatePurchaseOrder(
          createDto.purchaseOrderId,
          tenantId,
        );
      if (!purchaseOrder) {
        throw new BadRequestException("Purchase order not found");
      }
    }

    // Validate material transfer if provided
    if (createDto.materialTransferId) {
      const materialTransfer =
        await this.factoryReceivingRepository.validateMaterialTransfer(
          createDto.materialTransferId,
          tenantId,
        );
      if (!materialTransfer) {
        throw new BadRequestException("Material transfer not found");
      }
    }

    // Validate supplier if provided
    if (createDto.supplierId) {
      const supplier = await this.factoryReceivingRepository.validateSupplier(
        createDto.supplierId,
        tenantId,
      );
      if (!supplier) {
        throw new BadRequestException("Supplier not found");
      }
    }

    // Validate materials
    for (const item of createDto.items) {
      const material = await this.factoryReceivingRepository.validateMaterial(
        item.materialId,
        tenantId,
      );
      if (!material) {
        throw new BadRequestException(
          `Material with ID ${item.materialId} not found`,
        );
      }
    }

    // Generate unique receiving number if not provided
    if (!createDto.receivingNumber) {
      createDto.receivingNumber = await this.generateReceivingNumber(tenantId);
    }

    const factoryReceiving = await this.factoryReceivingRepository.create(
      {
        ...createDto,
        receivedById: userId,
      },
      tenantId,
    );

    // Log audit
    await this.auditService.log(
      tenantClient,
      userId,
      "USER",
      "FactoryReceiving",
      factoryReceiving.id,
      "CREATE",
      undefined,
      factoryReceiving,
    );

    return factoryReceiving;
  }

  async findAll(tenantId: string, filters: any) {
    return this.factoryReceivingRepository.findAll(tenantId, filters);
  }

  async findOne(id: string, tenantId: string) {
    const factoryReceiving = await this.factoryReceivingRepository.findOne(
      id,
      tenantId,
    );
    if (!factoryReceiving) {
      throw new NotFoundException("Factory receiving not found");
    }
    return factoryReceiving;
  }

  async update(
    tenantClient: PrismaClient,
    id: string,
    updateDto: UpdateFactoryReceivingDto,
    tenantId: string,
    userId: string,
  ) {
    const existingReceiving = await this.findOne(id, tenantId);

    // Validate status transitions
    if (
      updateDto.status &&
      !this.isValidStatusTransition(existingReceiving.status, updateDto.status)
    ) {
      throw new BadRequestException(
        `Invalid status transition from ${existingReceiving.status} to ${updateDto.status}`,
      );
    }

    const updatedReceiving = await this.factoryReceivingRepository.update(
      tenantClient,
      id,
      updateDto,
      tenantId,
    );

    // Log audit
    await this.auditService.log(
      tenantClient,
      userId,
      "USER",
      "FactoryReceiving",
      id,
      "UPDATE",
      existingReceiving,
      updatedReceiving,
    );

    return updatedReceiving;
  }

  async remove(
    tenantClient: PrismaClient,
    id: string,
    tenantId: string,
    userId: string,
  ) {
    const existingReceiving = await this.findOne(id, tenantId);

    // Only allow deletion of receiving in PENDING status
    if (existingReceiving.status !== ReceivingStatus.PENDING) {
      throw new BadRequestException(
        "Can only delete factory receiving in PENDING status",
      );
    }

    await this.factoryReceivingRepository.remove(tenantClient, id, tenantId);

    // Log audit
    await this.auditService.log(
      tenantClient,
      userId,
      "USER",
      "FactoryReceiving",
      id,
      "DELETE",
      existingReceiving,
      undefined,
    );
  }

  async startInspection(
    tenantClient: PrismaClient,
    id: string,
    inspectorId: string,
    comments: string,
    tenantId: string,
  ) {
    const existingReceiving = await this.findOne(id, tenantId);

    if (existingReceiving.status !== ReceivingStatus.PENDING) {
      throw new BadRequestException(
        "Can only start inspection for factory receiving in PENDING status",
      );
    }

    const updatedReceiving = await this.factoryReceivingRepository.updateStatus(
      tenantClient,
      id,
      ReceivingStatus.INSPECTING,
      tenantId,
      inspectorId,
      comments,
    );

    // Log audit
    await this.auditService.log(
      tenantClient,
      inspectorId,
      "USER",
      "FactoryReceiving",
      id,
      "UPDATE",
      { status: existingReceiving.status },
      { status: ReceivingStatus.INSPECTING, inspectionComments: comments },
    );

    return updatedReceiving;
  }

  async approveReceiving(
    tenantClient: PrismaClient,
    id: string,
    approverId: string,
    comments: string,
    tenantId: string,
  ) {
    const existingReceiving = await this.findOne(id, tenantId);

    if (
      ![ReceivingStatus.INSPECTING, ReceivingStatus.PENDING].includes(
        String(existingReceiving.status) as any,
      )
    ) {
      throw new BadRequestException(
        "Can only approve factory receiving in INSPECTING or PENDING status",
      );
    }

    const updatedReceiving = await this.factoryReceivingRepository.updateStatus(
      tenantClient,
      id,
      ReceivingStatus.APPROVED,
      tenantId,
      approverId,
      comments,
    );

    // Log audit
    await this.auditService.log(
      tenantClient,
      approverId,
      "USER",
      "FactoryReceiving",
      id,
      "APPROVE",
      { status: existingReceiving.status },
      { status: ReceivingStatus.APPROVED, approvalComments: comments },
    );

    return updatedReceiving;
  }

  async rejectReceiving(
    tenantClient: PrismaClient,
    id: string,
    approverId: string,
    comments: string,
    tenantId: string,
  ) {
    const existingReceiving = await this.findOne(id, tenantId);

    if (
      ![ReceivingStatus.INSPECTING, ReceivingStatus.PENDING].includes(
        String(existingReceiving.status) as any,
      )
    ) {
      throw new BadRequestException(
        "Can only reject factory receiving in INSPECTING or PENDING status",
      );
    }

    const updatedReceiving = await this.factoryReceivingRepository.updateStatus(
      tenantClient,
      id,
      ReceivingStatus.REJECTED,
      tenantId,
      approverId,
      comments,
    );

    // Log audit
    await this.auditService.log(
      tenantClient,
      approverId,
      "USER",
      "FactoryReceiving",
      id,
      "UPDATE",
      { status: existingReceiving.status },
      { status: ReceivingStatus.REJECTED, approvalComments: comments },
    );

    return updatedReceiving;
  }

  async quarantineReceiving(
    tenantClient: PrismaClient,
    id: string,
    approverId: string,
    comments: string,
    tenantId: string,
  ) {
    const existingReceiving = await this.findOne(id, tenantId);

    if (
      ![ReceivingStatus.INSPECTING, ReceivingStatus.PENDING].includes(
        String(existingReceiving.status) as any,
      )
    ) {
      throw new BadRequestException(
        "Can only quarantine factory receiving in INSPECTING or PENDING status",
      );
    }

    const updatedReceiving = await this.factoryReceivingRepository.updateStatus(
      tenantClient,
      id,
      ReceivingStatus.QUARANTINE,
      tenantId,
      approverId,
      comments,
    );

    // Log audit
    await this.auditService.log(
      tenantClient,
      approverId,
      "USER",
      "FactoryReceiving",
      id,
      "UPDATE",
      { status: existingReceiving.status },
      { status: ReceivingStatus.QUARANTINE, approvalComments: comments },
    );

    return updatedReceiving;
  }

  async completeReceiving(
    tenantClient: PrismaClient,
    id: string,
    completerId: string,
    tenantId: string,
  ) {
    const existingReceiving = await this.findOne(id, tenantId);

    if (existingReceiving.status !== ReceivingStatus.APPROVED) {
      throw new BadRequestException(
        "Can only complete factory receiving that is approved",
      );
    }

    // Get receiving with items and quality inspections
    const receivingWithItems = await tenantClient.factoryReceiving.findUnique({
      where: { id },
      include: {
        items: {
          include: {
            qualityInspections: {
              orderBy: {
                inspectedDate: "desc",
              },
              take: 1, // Latest inspection
            },
          },
        },
        warehouse: true,
      },
    });

    if (!receivingWithItems) {
      throw new NotFoundException("Factory receiving not found");
    }

    // Only add stock for ACCEPTED items (quality gate)
    return tenantClient.$transaction(async (tx) => {
      const stockMovements = [];
      const createdBatches = [];

      for (const item of receivingWithItems.items) {
        // Check quality status - only ACCEPT items go to stock
        const latestInspection = item.qualityInspections[0];
        const qualityStatus = latestInspection?.qualityStatus;

        // If no inspection, check if item was rejected
        // Rejected items don't go to stock
        if (
          qualityStatus === "FAILED" ||
          item.rejectedQuantity >= item.receivedQuantity
        ) {
          this.logger.warn(
            `Receiving ${existingReceiving.receivingNumber}: Item ${item.materialId} rejected or failed quality check. Not adding to stock.`,
          );
          continue;
        }

        // Calculate accepted quantity (received - rejected)
        const acceptedQuantity =
          item.receivedQuantity - (item.rejectedQuantity || 0);

        if (acceptedQuantity <= 0) {
          continue; // Nothing to add
        }

        // Auto-create batch - generate batch number if not provided
        let batchNumber: string | undefined;
        let expiryDate: Date | undefined;
        let manufacturingDate: Date | undefined;

        // Always create a batch for received items
        // If batch number not provided, auto-generate one
        if (!item.batchNumber) {
          // Auto-generate batch number: PRODUCT-CODE-DATE-SEQUENCE
          // e.g., CT-81-20260130-001
          const productCode =
            (
              await tx.product.findUnique({
                where: { id: item.materialId },
                select: { sku: true },
              })
            )?.sku || "PRD";

          const today = new Date()
            .toISOString()
            .split("T")[0]
            .replace(/-/g, "");
          const sequence = "001"; // Could be incremented if needed
          batchNumber = `${productCode}-${today}-${sequence}`;
        } else {
          batchNumber = item.batchNumber;
        }

        // If expiry date not provided, set default (1 year from today)
        if (!item.expiryDate) {
          const oneYearLater = new Date();
          oneYearLater.setFullYear(oneYearLater.getFullYear() + 1);
          expiryDate = oneYearLater;
        } else {
          expiryDate = item.expiryDate;
        }

        // Manufacturing date - use receiving date or provided date
        manufacturingDate = existingReceiving.receivedDate || new Date();

        // Record stock increase with batch auto-creation
        const movement = await this.stockLedgerService.recordMovement(
          tenantClient,
          {
            productId: item.materialId,
            warehouseId: existingReceiving.warehouseId,
            zoneId: undefined, // TODO: Extract from receiving details if needed
            quantity: acceptedQuantity,
            movementType: StockTransactionType.IN, // Factory receiving from supplier
            referenceType: "FACTORY_RECEIVING",
            referenceId: id,
            remarks: `Factory receiving ${existingReceiving.receivingNumber} - Quality accepted${item.rejectedQuantity > 0 ? ` (${item.rejectedQuantity} rejected)` : ""}`,
            userId: completerId,
            batchNumber: batchNumber,
            expiryDate: expiryDate,
            manufacturingDate: manufacturingDate,
            receivedDate: existingReceiving.receivedDate || new Date(),
          },
          tx,
        );

        stockMovements.push(movement);

        // Extract batch ID if created (check ledgerEntry.batchId from movement result)
        const createdBatchId =
          (movement as any).ledgerEntry?.batchId || (movement as any).batchId;
        if (createdBatchId) {
          const batch = await tx.batch.findUnique({
            where: { id: createdBatchId },
            select: {
              id: true,
              batchNumber: true,
            },
          });
          if (batch) {
            createdBatches.push(batch);
          }
        }
      }

      // Update receiving status to COMPLETED
      const updatedReceiving =
        await this.factoryReceivingRepository.updateStatus(
          tx,
          id,
          ReceivingStatus.COMPLETED,
          tenantId,
          completerId,
        );

      // Log audit
      await this.auditService.log(
        tenantClient,
        completerId,
        "USER",
        "FactoryReceiving",
        id,
        "MARK_RECEIVED",
        { status: existingReceiving.status },
        {
          status: ReceivingStatus.COMPLETED,
          stockMovements,
          createdBatches,
        },
      );

      this.logger.log(
        `Factory receiving ${existingReceiving.receivingNumber} completed. Stock added with batch auto-creation.`,
      );

      return updatedReceiving;
    });
  }

  async updateItem(
    tenantClient: PrismaClient,
    id: string,
    updateDto: any,
    tenantId: string,
    userId: string,
  ) {
    const item = await this.factoryReceivingRepository.updateItem(
      tenantClient,
      id,
      updateDto,
      tenantId,
    );

    // Log audit
    await this.auditService.log(
      tenantClient,
      userId,
      "USER",
      "FactoryReceivingItem",
      id,
      "UPDATE",
      undefined,
      item,
    );

    return item;
  }

  async createQualityInspection(
    tenantClient: PrismaClient,
    createDto: any,
    tenantId: string,
    userId: string,
  ) {
    // Validate required fields
    if (!createDto.receivingItemId) {
      throw new BadRequestException("receivingItemId is required");
    }

    if (!createDto.qualityStatus) {
      throw new BadRequestException("qualityStatus is required");
    }

    // Validate qualityStatus enum values (MVP: PASSED/FAILED only)
    const validStatuses = ["PASSED", "FAILED", "CONDITIONAL"];
    if (!validStatuses.includes(createDto.qualityStatus)) {
      throw new BadRequestException(
        `qualityStatus must be one of: ${validStatuses.join(", ")}`,
      );
    }

    // Prepare DTO with inspectedById
    const dtoToPass = {
      receivingItemId: createDto.receivingItemId,
      inspectionType: createDto.inspectionType || "VISUAL",
      qualityStatus: createDto.qualityStatus,
      results: createDto.results || createDto.qualityStatus,
      notes: createDto.notes,
      observations: createDto.observations,
      inspectedById: userId,
    };

    try {
      // Get the receiving item to find the parent receiving
      const receivingItem = await tenantClient.factoryReceivingItem.findUnique({
        where: { id: createDto.receivingItemId },
        include: {
          factoryReceiving: {
            include: {
              items: {
                include: {
                  qualityInspections: {
                    orderBy: { inspectedDate: "desc" },
                    take: 1, // Latest inspection per item
                  },
                },
              },
            },
          },
        },
      });

      if (!receivingItem) {
        throw new NotFoundException(
          `Receiving item not found: ${createDto.receivingItemId}`,
        );
      }

      const factoryReceiving = receivingItem.factoryReceiving;

      // Create inspection using tenant-scoped client
      const inspection =
        await this.factoryReceivingRepository.createQualityInspection(
          tenantClient,
          dtoToPass,
          tenantId,
        );

      // Log audit
      await this.auditService.log(
        tenantClient,
        userId,
        "USER",
        "QualityInspection",
        inspection.id,
        "CREATE",
        undefined,
        inspection,
      );

      // After creating inspection, check if all items are inspected and update receiving status
      this.logger.log(
        `[QualityInspection] Created inspection for item ${createDto.receivingItemId}, checking receiving ${factoryReceiving.id} status`,
      );

      // Check and update receiving status based on all quality inspections
      await this.checkAndUpdateReceivingStatus(
        tenantClient,
        factoryReceiving.id,
        tenantId,
        userId,
      );

      return inspection;
    } catch (error: any) {
      // If inspection already exists, still check and update status
      if (error.message && error.message.includes("already exists")) {
        this.logger.log(
          `[QualityInspection] Inspection already exists for item ${createDto.receivingItemId}, checking receiving status anyway`,
        );

        // Get the receiving item to find the parent receiving
        const receivingItem =
          await tenantClient.factoryReceivingItem.findUnique({
            where: { id: createDto.receivingItemId },
            include: {
              factoryReceiving: true,
            },
          });

        if (receivingItem && receivingItem.factoryReceiving) {
          // Check and update receiving status based on all quality inspections
          await this.checkAndUpdateReceivingStatus(
            tenantClient,
            receivingItem.factoryReceiving.id,
            tenantId,
            userId,
          );
        }

        throw new BadRequestException(error.message);
      }

      // Transform other domain errors to BadRequestException
      if (error.message) {
        if (error.message.includes("not found")) {
          throw new NotFoundException(error.message);
        }
        throw new BadRequestException(error.message);
      }
      throw error;
    }
  }

  /**
   * Check and update receiving status based on quality inspections
   * This method can be called after creating an inspection or manually to sync status
   */
  async checkAndUpdateReceivingStatus(
    tenantClient: PrismaClient,
    receivingId: string,
    tenantId: string,
    userId: string,
  ) {
    const updatedReceiving = await tenantClient.factoryReceiving.findUnique({
      where: { id: receivingId },
      include: {
        items: {
          include: {
            qualityInspections: {
              orderBy: { inspectedDate: "desc" },
              take: 1,
            },
          },
        },
      },
    });

    if (!updatedReceiving || updatedReceiving.items.length === 0) {
      return;
    }

    this.logger.log(
      `[StatusCheck] Receiving ${updatedReceiving.receivingNumber} has ${updatedReceiving.items.length} items, checking inspection status`,
    );

    // Check if all items have quality inspections
    const allItemsInspected = updatedReceiving.items.every(
      (item) => item.qualityInspections && item.qualityInspections.length > 0,
    );

    this.logger.log(
      `[StatusCheck] Receiving ${updatedReceiving.receivingNumber}: allItemsInspected=${allItemsInspected}, ` +
        `items with inspections: ${updatedReceiving.items.filter((item) => item.qualityInspections && item.qualityInspections.length > 0).length}/${updatedReceiving.items.length}`,
    );

    if (allItemsInspected) {
      // Determine overall status based on quality results
      const hasFailed = updatedReceiving.items.some(
        (item) => item.qualityInspections[0]?.qualityStatus === "FAILED",
      );
      const hasConditional = updatedReceiving.items.some(
        (item) => item.qualityInspections[0]?.qualityStatus === "CONDITIONAL",
      );
      const allPassed = updatedReceiving.items.every(
        (item) => item.qualityInspections[0]?.qualityStatus === "PASSED",
      );

      this.logger.log(
        `[StatusCheck] Quality inspection status check for receiving ${updatedReceiving.receivingNumber}: ` +
          `allItemsInspected=${allItemsInspected}, hasFailed=${hasFailed}, hasConditional=${hasConditional}, allPassed=${allPassed}, ` +
          `currentStatus=${updatedReceiving.status}, items=${updatedReceiving.items.length}`,
      );

      let newStatus: ReceivingStatus;
      if (hasFailed) {
        newStatus = ReceivingStatus.REJECTED;
      } else if (hasConditional) {
        newStatus = ReceivingStatus.INSPECTING; // Keep in inspection for conditional items
      } else if (allPassed) {
        newStatus = ReceivingStatus.APPROVED; // All passed, ready for approval
      } else {
        newStatus = ReceivingStatus.INSPECTING; // Default to inspecting
      }

      this.logger.log(
        `[StatusCheck] Determined new status: ${newStatus} for receiving ${updatedReceiving.receivingNumber}`,
      );

      // Only update if status changed
      if (updatedReceiving.status !== newStatus) {
        await this.factoryReceivingRepository.updateStatus(
          tenantClient,
          receivingId,
          newStatus,
          tenantId,
          userId,
          `Status updated after quality inspection: ${newStatus}`,
        );

        this.logger.log(
          `✅ [StatusCheck] Updated receiving ${updatedReceiving.receivingNumber} status from ${updatedReceiving.status} to ${newStatus} after quality inspection`,
        );
      } else {
        this.logger.log(
          `[StatusCheck] Status unchanged for receiving ${updatedReceiving.receivingNumber}: ${updatedReceiving.status}`,
        );
      }
    } else {
      // Not all items inspected yet, ensure status is INSPECTING
      if (updatedReceiving.status !== ReceivingStatus.INSPECTING) {
        await this.factoryReceivingRepository.updateStatus(
          tenantClient,
          receivingId,
          ReceivingStatus.INSPECTING,
          tenantId,
          userId,
          "Quality inspection in progress",
        );
      }
    }
  }

  async getFactoryReceivingStats(tenantId: string, warehouseId?: string) {
    return this.factoryReceivingRepository.getFactoryReceivingStats(
      tenantId,
      warehouseId,
    );
  }

  async getPendingInspections(tenantId: string) {
    return this.factoryReceivingRepository.getPendingInspections(tenantId);
  }

  private async generateReceivingNumber(tenantId: string): Promise<string> {
    const date = new Date();
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");

    // Count existing receivings for this month
    const count = await this.factoryReceivingRepository.countReceivingsInMonth(
      tenantId,
      year,
      month,
    );

    return `FR-${year}${month}-${String(count + 1).padStart(4, "0")}`;
  }

  private isValidStatusTransition(
    currentStatus: any,
    newStatus: ReceivingStatus,
  ): boolean {
    const current = String(currentStatus);
    const validTransitions = {
      [ReceivingStatus.PENDING]: [
        ReceivingStatus.INSPECTING,
        ReceivingStatus.APPROVED,
        ReceivingStatus.REJECTED,
        ReceivingStatus.QUARANTINE,
      ],
      [ReceivingStatus.INSPECTING]: [
        ReceivingStatus.APPROVED,
        ReceivingStatus.REJECTED,
        ReceivingStatus.QUARANTINE,
      ],
      [ReceivingStatus.APPROVED]: [ReceivingStatus.COMPLETED],
      [ReceivingStatus.REJECTED]: [], // Terminal state
      [ReceivingStatus.QUARANTINE]: [
        ReceivingStatus.APPROVED,
        ReceivingStatus.REJECTED,
      ],
      [ReceivingStatus.COMPLETED]: [], // Terminal state
    };

    return (validTransitions as any)[current]?.includes(newStatus) ?? false;
  }
}
