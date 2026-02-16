import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
} from "@nestjs/common";
import {
  CashTransactionType,
  PaymentMethod,
  PrismaClient,
  Prisma,
  StockTransactionType,
} from "@prisma/client";
import { StockTransactionsService } from "../stock-transactions/stock-transactions.service";
import { StockLedgerService } from "../common/services/stock-ledger.service";
import { FinancialEventService } from "../common/services/financial-event.service";
import { AuditService } from "../audit/audit.service";
import { WarehouseValidationService } from "../common/services/warehouse-validation.service";
import { CreatePurchaseOrderDto } from "./dto/create-purchase-order.dto";
import { UpdatePurchaseOrderDto } from "./dto/update-purchase-order.dto";
import { CreatePurchaseReturnDto } from "./dto/create-purchase-return.dto";
import { MarkReceivedDto } from "./dto/mark-received.dto";
import { PurchaseQueryDto } from "./dto/purchase-query.dto";
import { PaginationDto } from "../common/dto/pagination.dto";
import { createPaginatedResponse } from "../common/utils/pagination.helper";
import { UpdatePaymentDto } from "./dto/update-payment.dto";
import { CashInHandService } from "../cash-in-hand/cash-in-hand.service";
import PDFDocument from "pdfkit";
import { MasterPrismaService } from "../master-prisma/master-prisma.service";
import { InvoiceSettingsService } from "../invoice-settings/invoice-settings.service";

@Injectable()
export class PurchaseService {
  private readonly logger = new Logger(PurchaseService.name);

  constructor(
    private stockTransactionsService: StockTransactionsService, // Keep for backward compatibility
    private stockLedgerService: StockLedgerService,
    private financialEventService: FinancialEventService,
    private auditService: AuditService,
    private warehouseValidationService: WarehouseValidationService,
    private cashInHandService: CashInHandService,
    private masterPrisma: MasterPrismaService,
    private invoiceSettingsService: InvoiceSettingsService,
  ) {}

  private getPrisma(tenantClient?: PrismaClient): PrismaClient {
    if (!tenantClient) {
      throw new BadRequestException("Tenant context is required for purchases");
    }

    return tenantClient;
  }

  async createPurchaseOrder(
    tenantClient: PrismaClient,
    createPurchaseOrderDto: CreatePurchaseOrderDto,
    userId: string,
  ) {
    const prisma = this.getPrisma(tenantClient);
    this.logger.log(
      `Creating purchase order for supplier: ${createPurchaseOrderDto.supplierId}`,
    );

    // Validate supplier exists
    const supplier = await prisma.supplier.findUnique({
      where: { id: createPurchaseOrderDto.supplierId },
    });

    if (!supplier) {
      throw new NotFoundException("Supplier not found");
    }

    // Validate products exist
    const productIds = createPurchaseOrderDto.items.map(
      (item) => item.productId,
    );
    const products = await prisma.product.findMany({
      where: { id: { in: productIds } },
    });

    if (products.length !== productIds.length) {
      throw new BadRequestException("One or more products not found");
    }

    // Generate order number
    const orderNumber = await this.generateOrderNumber(prisma);

    // Calculate total amount
    const totalAmount = createPurchaseOrderDto.items.reduce(
      (sum, item) => sum + Number(item.totalPrice),
      0,
    );

    // Create purchase order in transaction
    const result = await prisma.$transaction(async (tx) => {
      // Create purchase order
      const purchaseOrder = await tx.purchaseOrder.create({
        data: {
          orderNumber,
          supplierId: createPurchaseOrderDto.supplierId,
          referenceNo: createPurchaseOrderDto.referenceNo,
          orderDate: new Date(createPurchaseOrderDto.orderDate),
          expectedDate: createPurchaseOrderDto.expectedDate
            ? new Date(createPurchaseOrderDto.expectedDate)
            : null,
          totalAmount,
          remarks: createPurchaseOrderDto.remarks,
          createdBy: userId,
        },
      });

      // Create purchase items
      const purchaseItems = await Promise.all(
        createPurchaseOrderDto.items.map(async (item) => {
          return tx.purchaseItem.create({
            data: {
              purchaseOrderId: purchaseOrder.id,
              productId: item.productId,
              quantity: item.quantity,
              costPrice: item.costPrice,
              retailPrice: item.retailPrice,
              expiryDate: item.expiryDate ? new Date(item.expiryDate) : null,
              totalPrice: item.totalPrice,
            },
          });
        }),
      );

      return { purchaseOrder, purchaseItems };
    });

    // Log audit trail
    await this.auditService.log(
      tenantClient,
      userId,
      "USER",
      "PurchaseOrder",
      result.purchaseOrder.id,
      "CREATE",
      undefined,
      result.purchaseOrder,
    );

    // CREATE SUPPLIER PAYABLE FINANCIAL EVENT
    try {
      const totalAmount = Number(result.purchaseOrder.totalAmount);

      await this.financialEventService.recordEvent(tenantClient, {
        eventType: "SUPPLIER_PAYABLE" as any,
        amount: totalAmount,
        referenceType: "PURCHASE_ORDER",
        referenceId: result.purchaseOrder.id,
      });

      this.logger.log(
        `Supplier payable recorded: ${totalAmount} for ${supplier.name}`,
      );
    } catch (error) {
      this.logger.warn(`Failed to create financial event: ${error.message}`);
      // Don't fail PO creation if event fails, but log it
    }

    this.logger.log(
      `Purchase order created successfully: ${result.purchaseOrder.id}`,
    );

    return {
      ...result.purchaseOrder,
      items: result.purchaseItems,
      supplier,
    };
  }

  async findAll(tenantClient: PrismaClient, queryDto: PurchaseQueryDto) {
    const prisma = this.getPrisma(tenantClient);
    const {
      page,
      limit,
      search,
      supplierId,
      status,
      paymentStatus,
      startDate,
      endDate,
    } = queryDto;
    const pageNumber = Number(page) || 1;
    const limitNumber = Number(limit) || 10;

    const where: Prisma.PurchaseOrderWhereInput = {};

    if (search) {
      where.OR = [
        { orderNumber: { contains: search, mode: "insensitive" } },
        { referenceNo: { contains: search, mode: "insensitive" } },
        { supplier: { name: { contains: search, mode: "insensitive" } } },
      ];
    }

    if (supplierId) {
      where.supplierId = supplierId;
    }

    if (status) {
      where.status = status as any;
    }

    if (paymentStatus) {
      where.paymentStatus = paymentStatus as any;
    }

    if (startDate || endDate) {
      where.orderDate = {};
      if (startDate) where.orderDate.gte = new Date(startDate);
      if (endDate) where.orderDate.lte = new Date(endDate);
    }

    const [purchaseOrders, total] = await Promise.all([
      prisma.purchaseOrder.findMany({
        where,
        include: {
          supplier: {
            select: {
              id: true,
              name: true,
              contactPerson: true,
              email: true,
              phone: true,
            },
          },
          items: {
            include: {
              product: {
                select: {
                  id: true,
                  name: true,
                  sku: true,
                  uom: {
                    select: {
                      symbol: true,
                    },
                  },
                },
              },
            },
          },
          creator: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
        },
        orderBy: { createdAt: "desc" },
        skip: (pageNumber - 1) * limitNumber,
        take: limitNumber,
      }),
      prisma.purchaseOrder.count({ where }),
    ]);

    return createPaginatedResponse(
      purchaseOrders,
      total,
      pageNumber,
      limitNumber,
    );
  }

  async findOne(tenantClient: PrismaClient, id: string) {
    const prisma = this.getPrisma(tenantClient);
    const purchaseOrder = await prisma.purchaseOrder.findUnique({
      where: { id },
      include: {
        supplier: true,
        items: {
          include: {
            product: {
              include: {
                uom: true,
                category: true,
              },
            },
          },
        },
        creator: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
        stockTransactions: {
          include: {
            product: {
              select: {
                id: true,
                name: true,
                sku: true,
              },
            },
            toLocation: {
              select: {
                id: true,
                name: true,
              },
            },
          },
        },
        returns: {
          include: {
            items: {
              include: {
                product: {
                  select: {
                    id: true,
                    name: true,
                    sku: true,
                  },
                },
              },
            },
          },
        },
      },
    });

    if (!purchaseOrder) {
      throw new NotFoundException("Purchase order not found");
    }

    return purchaseOrder;
  }

  async update(
    tenantClient: PrismaClient,
    id: string,
    updatePurchaseOrderDto: UpdatePurchaseOrderDto,
    userId: string,
  ) {
    const prisma = this.getPrisma(tenantClient);
    const existingOrder = await prisma.purchaseOrder.findUnique({
      where: { id },
      include: {
        items: true,
      },
    });

    if (!existingOrder) {
      throw new NotFoundException("Purchase order not found");
    }

    // Prevent updates to received orders
    if (existingOrder.status === "RECEIVED") {
      throw new BadRequestException("Cannot update received purchase order");
    }

    const { items, ...orderUpdates } = updatePurchaseOrderDto;

    const updateData: Prisma.PurchaseOrderUpdateInput = {};

    if (orderUpdates.orderDate) {
      updateData.orderDate = new Date(orderUpdates.orderDate);
    }

    if (orderUpdates.expectedDate !== undefined) {
      updateData.expectedDate = orderUpdates.expectedDate
        ? new Date(orderUpdates.expectedDate)
        : null;
    }

    if (orderUpdates.remarks !== undefined) {
      updateData.remarks = orderUpdates.remarks;
    }

    if (orderUpdates.referenceNo !== undefined) {
      updateData.referenceNo = orderUpdates.referenceNo;
    }

    if (orderUpdates.supplierId) {
      updateData.supplier = {
        connect: { id: orderUpdates.supplierId },
      };
    }

    if (orderUpdates.status) {
      updateData.status = orderUpdates.status;
    }

    if (orderUpdates.paymentStatus) {
      updateData.paymentStatus = orderUpdates.paymentStatus;
    }

    if (orderUpdates.amountPaid !== undefined) {
      updateData.amountPaid = new Prisma.Decimal(orderUpdates.amountPaid);
    }

    let updatedOrder;

    await prisma.$transaction(async (tx) => {
      let totalAmount = Number(existingOrder.totalAmount);

      if (items) {
        if (!items.length) {
          throw new BadRequestException(
            "Purchase order must include at least one item",
          );
        }

        const productIds = items.map((item) => item.productId);
        const products = await tx.product.findMany({
          where: { id: { in: productIds } },
        });

        if (products.length !== productIds.length) {
          throw new BadRequestException("One or more products not found");
        }

        await tx.purchaseItem.deleteMany({
          where: { purchaseOrderId: id },
        });

        const createdItems = await Promise.all(
          items.map((item) =>
            tx.purchaseItem.create({
              data: {
                purchaseOrderId: id,
                productId: item.productId,
                quantity: item.quantity,
                costPrice: new Prisma.Decimal(item.costPrice),
                retailPrice: new Prisma.Decimal(
                  item.retailPrice ?? item.costPrice,
                ),
                expiryDate: item.expiryDate ? new Date(item.expiryDate) : null,
                totalPrice: new Prisma.Decimal(
                  item.totalPrice ?? item.quantity * item.costPrice,
                ),
              },
            }),
          ),
        );

        totalAmount = createdItems.reduce(
          (sum, item) => sum + Number(item.totalPrice),
          0,
        );
        updateData.totalAmount = new Prisma.Decimal(totalAmount);
      }

      updatedOrder = await tx.purchaseOrder.update({
        where: { id },
        data: updateData,
        include: {
          supplier: {
            select: {
              id: true,
              name: true,
              contactPerson: true,
              email: true,
              phone: true,
            },
          },
          items: {
            include: {
              product: {
                include: {
                  uom: true,
                },
              },
            },
          },
        },
      });
    });

    // Log audit trail
    await this.auditService.log(
      tenantClient,
      userId,
      "USER",
      "PurchaseOrder",
      id,
      "UPDATE",
      existingOrder,
      updatedOrder,
    );

    this.logger.log(`Purchase order updated: ${id}`);

    return updatedOrder;
  }

  async markAsReceived(
    tenantClient: PrismaClient,
    id: string,
    markReceivedDto: MarkReceivedDto,
    userId: string,
  ) {
    const prisma = this.getPrisma(tenantClient);
    const purchaseOrder = await prisma.purchaseOrder.findUnique({
      where: { id },
      include: {
        items: {
          include: {
            product: true,
          },
        },
        supplier: true,
      },
    });

    if (!purchaseOrder) {
      throw new NotFoundException("Purchase order not found");
    }

    // Defensive check: Prevent double receive
    if (purchaseOrder.status === "RECEIVED") {
      throw new BadRequestException(
        "Purchase order already marked as received. Cannot receive again.",
      );
    }

    // Defensive check: Prevent receiving cancelled orders
    if (purchaseOrder.status === "CANCELLED") {
      throw new BadRequestException(
        "Cannot receive a cancelled purchase order",
      );
    }

    // Validate warehouse is provided (required for Phase 4)
    const warehouseId = markReceivedDto.warehouseId;
    if (!warehouseId) {
      throw new BadRequestException(
        "Warehouse ID is required. Please specify a warehouse when receiving the purchase order.",
      );
    }

    // Verify warehouse exists and is active
    const warehouse = await prisma.warehouse.findUnique({
      where: { id: warehouseId },
    });

    if (!warehouse) {
      throw new NotFoundException(
        `Warehouse with ID ${warehouseId} not found.`,
      );
    }

    if (!warehouse.isActive || warehouse.status !== "ACTIVE") {
      throw new BadRequestException(
        `Warehouse ${warehouse.name} is not active. Please select an active warehouse.`,
      );
    }

    // BUSINESS RULE: WAREHOUSE TYPE SEGREGATION (CRITICAL)
    // When a purchase order is received:
    // - DISPATCH warehouses are DISABLED (rejected)
    // - STORAGE warehouses are REQUIRED (only option)
    // This ensures all incoming purchases go to storage, not dispatch
    await this.warehouseValidationService.validateWarehouseTypeForReceiving(
      tenantClient,
      warehouseId,
      "Purchase Receipt",
    );

    // Validate zone if provided
    const zoneId = markReceivedDto.zoneId;
    if (zoneId) {
      const zone = await prisma.warehouseZone.findUnique({
        where: { id: zoneId },
      });

      if (!zone) {
        throw new NotFoundException(`Zone with ID ${zoneId} not found.`);
      }

      // PHASE 1 RULE 1: Zone type must match warehouse type
      // STORAGE warehouses must have RAW_MATERIALS or QUARANTINE zones only
      await this.warehouseValidationService.validateZoneTypeMatch(
        tenantClient,
        zoneId,
        warehouse.warehouseType,
      );

      if (zone.warehouseId !== warehouseId) {
        throw new BadRequestException(
          `Zone ${zone.name} does not belong to warehouse ${warehouse.name}.`,
        );
      }

      if (!zone.isActive) {
        throw new BadRequestException(
          `Zone ${zone.name} is not active. Please select an active zone.`,
        );
      }
    }

    // Compute previously received quantities from stock transactions
    const productIds = purchaseOrder.items.map((i) => i.productId);
    const priorReceipts = await prisma.stockTransaction.findMany({
      where: {
        type: "RECEIPT",
        productId: { in: productIds },
        OR: [
          { purchaseOrderId: id },
          { referenceNo: purchaseOrder.orderNumber },
        ],
      },
      select: { productId: true, quantity: true },
    });
    const receivedSoFarByProduct = priorReceipts.reduce<Map<string, number>>(
      (map, tr) => {
        map.set(
          tr.productId,
          (map.get(tr.productId) || 0) + Number(tr.quantity),
        );
        return map;
      },
      new Map(),
    );

    // Allocate previously received per item to correctly handle multiple items with same product
    const itemsByProduct = new Map<string, typeof purchaseOrder.items>();
    for (const item of purchaseOrder.items) {
      const arr = itemsByProduct.get(item.productId) || [];
      arr.push(item);
      itemsByProduct.set(item.productId, arr);
    }
    // Stable order by createdAt then id
    for (const [pid, arr] of itemsByProduct) {
      arr.sort((a, b) => {
        const aTime = (a as any).createdAt
          ? new Date((a as any).createdAt).getTime()
          : 0;
        const bTime = (b as any).createdAt
          ? new Date((b as any).createdAt).getTime()
          : 0;
        if (aTime !== bTime) return aTime - bTime;
        return a.id.localeCompare(b.id);
      });
    }
    const receivedSoFarByItemId = new Map<string, number>();
    for (const [pid, arr] of itemsByProduct) {
      let remainingReceivedForProduct = receivedSoFarByProduct.get(pid) || 0;
      for (const item of arr) {
        const orderedQty = Number(item.quantity);
        const alloc = Math.max(
          0,
          Math.min(orderedQty, remainingReceivedForProduct),
        );
        receivedSoFarByItemId.set(item.id, alloc);
        remainingReceivedForProduct -= alloc;
        if (remainingReceivedForProduct <= 0) remainingReceivedForProduct = 0;
      }
    }

    // Prepare per-item received plan
    const dtoItems = markReceivedDto.receivedItems || [];
    const dtoItemsById = new Map<string, (typeof dtoItems)[number]>();
    dtoItems.forEach((ri) => dtoItemsById.set(ri.itemId, ri));

    // Validation and status computation
    let willBeFullyReceived = true;

    // Build concrete receive instructions per purchase item
    const receiveInstructions = purchaseOrder.items.map((item) => {
      const ordered = Number(item.quantity);
      const receivedSoFar = receivedSoFarByItemId.get(item.id) || 0;
      const remaining = Math.max(0, ordered - receivedSoFar);

      const dto = dtoItemsById.get(item.id);

      const acceptedQuantity =
        dto?.acceptedQuantity !== undefined
          ? Number(dto.acceptedQuantity)
          : dto?.receivedQuantity !== undefined
            ? parseFloat(dto.receivedQuantity as any)
            : remaining;

      const rejectedQuantity = dto?.rejectedQuantity
        ? Number(dto.rejectedQuantity)
        : 0;

      if (acceptedQuantity < 0) {
        throw new BadRequestException(
          `Accepted quantity cannot be negative for item ${item.product?.name || item.productId}`,
        );
      }
      if (rejectedQuantity < 0) {
        throw new BadRequestException(
          `Rejected quantity cannot be negative for item ${item.product?.name || item.productId}`,
        );
      }
      if (rejectedQuantity > 0 && !dto?.reason) {
        throw new BadRequestException(
          `Reason is required when rejected quantity > 0 for item ${item.product?.name || item.productId}`,
        );
      }

      // Over-receipt validation unless allowed
      if (!markReceivedDto.allowOverReceive && acceptedQuantity > remaining) {
        throw new BadRequestException(
          `Accepted quantity (${acceptedQuantity}) exceeds remaining (${remaining}) for item ${item.product?.name || item.productId}. Enable over-receive to proceed.`,
        );
      }

      const newReceivedTotal = receivedSoFar + acceptedQuantity;
      const stillRemaining = Math.max(0, ordered - newReceivedTotal);

      if (stillRemaining > 0) {
        willBeFullyReceived = false;
      }

      return {
        item,
        ordered,
        receivedSoFar,
        remaining,
        acceptedQuantity,
        rejectedQuantity,
        reason: dto?.reason,
        remarks: dto?.remarks,
        stillRemaining,
      };
    });

    // If partial remains, require nextExpectedDate
    if (!willBeFullyReceived && !markReceivedDto.nextExpectedDate) {
      throw new BadRequestException(
        "Next expected date is required for partial receipts",
      );
    }

    const result = await prisma.$transaction(
      async (tx) => {
        // Update purchase order status and optional expected date
        const newStatus = willBeFullyReceived ? "RECEIVED" : "PARTIAL";

        const updatedOrder = await tx.purchaseOrder.update({
          where: { id },
          data: {
            status: newStatus as any,
            expectedDate:
              !willBeFullyReceived && markReceivedDto.nextExpectedDate
                ? new Date(markReceivedDto.nextExpectedDate)
                : purchaseOrder.expectedDate,
            remarks: markReceivedDto.remarks || purchaseOrder.remarks,
          },
        });

        // Record stock movements and financial events for accepted quantities
        for (const instr of receiveInstructions) {
          if (instr.acceptedQuantity > 0) {
            const itemCost =
              Number(instr.item.costPrice) * instr.acceptedQuantity;

            // Record stock movement via StockLedgerService (single source of truth)
            this.logger.log(
              `Recording stock movement for PO ${purchaseOrder.orderNumber}: productId=${instr.item.productId}, warehouseId=${warehouseId}, zoneId=${zoneId}, quantity=${instr.acceptedQuantity}`,
            );

            await this.stockLedgerService.recordMovement(
              tenantClient,
              {
                productId: instr.item.productId,
                warehouseId: warehouseId, // Use warehouse from DTO or default
                zoneId: zoneId, // Use zone from DTO or default
                quantity: instr.acceptedQuantity, // Positive for purchase
                movementType: StockTransactionType.IN,
                referenceType: "PURCHASE",
                referenceId: purchaseOrder.id,
                remarks: `Purchase receive - PO ${purchaseOrder.orderNumber}${instr.reason ? ` (${instr.reason})` : ""}`,
                userId,
                // Batch creation fields if provided in DTO
                batchNumber: markReceivedDto.batchNumber,
                expiryDate: markReceivedDto.expiryDate
                  ? new Date(markReceivedDto.expiryDate)
                  : undefined,
                manufacturingDate: markReceivedDto.manufacturingDate
                  ? new Date(markReceivedDto.manufacturingDate)
                  : undefined,
                receivedDate: markReceivedDto.receivedDate
                  ? new Date(markReceivedDto.receivedDate)
                  : new Date(),
              },
              tx,
            );

            // Record financial event (COST_PURCHASE)
            await this.financialEventService.recordPurchaseCost(
              tenantClient,
              {
                amount: itemCost,
                productId: instr.item.productId,
                referenceType: "PURCHASE",
                referenceId: purchaseOrder.id,
                date: markReceivedDto.receivedDate
                  ? new Date(markReceivedDto.receivedDate)
                  : undefined,
              },
              tx,
            );
          }

          // Update product cost price if changed
          if (instr.item.costPrice !== instr.item.product.costPrice) {
            await tx.product.update({
              where: { id: instr.item.productId },
              data: { costPrice: instr.item.costPrice },
            });
          }
        }

        return { updatedOrder };
      },
      { maxWait: 5000, timeout: 20000 },
    );

    // Log audit trail
    await this.auditService.log(
      tenantClient,
      userId,
      "USER",
      "PurchaseOrder",
      id,
      "MARK_RECEIVED",
      {
        previousStatus: purchaseOrder.status,
      },
      {
        newStatus: result.updatedOrder.status,
        receivedDate: markReceivedDto.receivedDate || new Date().toISOString(),
        allowOverReceive: !!markReceivedDto.allowOverReceive,
      },
    );

    this.logger.log(`Purchase order marked as received: ${id}`);

    return result.updatedOrder;
  }

  async createPurchaseReturn(
    tenantClient: PrismaClient,
    createPurchaseReturnDto: CreatePurchaseReturnDto,
    userId: string,
  ) {
    const prisma = this.getPrisma(tenantClient);
    this.logger.log(
      `Creating purchase return for order: ${createPurchaseReturnDto.purchaseOrderId}`,
    );

    // Validate purchase order exists
    const purchaseOrder = await prisma.purchaseOrder.findUnique({
      where: { id: createPurchaseReturnDto.purchaseOrderId },
      include: { supplier: true },
    });

    if (!purchaseOrder) {
      throw new NotFoundException("Purchase order not found");
    }

    // Generate return number
    const returnNumber = await this.generateReturnNumber(prisma);

    // Calculate total amount
    const totalAmount = createPurchaseReturnDto.items.reduce(
      (sum, item) => sum + Number(item.totalPrice),
      0,
    );

    // Get default location (where stock is stored)
    const defaultLocation = await prisma.location.findFirst({
      orderBy: { createdAt: "asc" },
    });

    if (!defaultLocation) {
      throw new BadRequestException("No warehouse location found");
    }

    // Create purchase return in transaction
    const result = await prisma.$transaction(async (tx) => {
      // Create purchase return
      const purchaseReturn = await tx.purchaseReturn.create({
        data: {
          returnNumber,
          purchaseOrderId: createPurchaseReturnDto.purchaseOrderId,
          supplierId: createPurchaseReturnDto.supplierId,
          reason: createPurchaseReturnDto.reason,
          totalAmount,
          remarks: createPurchaseReturnDto.remarks,
          createdBy: userId,
        },
      });

      // Create return items and handle stock/financial events
      const returnItems = await Promise.all(
        createPurchaseReturnDto.items.map(async (item) => {
          const returnItem = await tx.purchaseReturnItem.create({
            data: {
              returnId: purchaseReturn.id,
              productId: item.productId,
              quantity: item.quantity,
              costPrice: item.costPrice,
              totalPrice: item.totalPrice,
              reason: item.reason,
            },
          });

          // Record stock movement (decrease stock - items returned to supplier)
          await this.stockLedgerService.recordMovement(
            tenantClient,
            {
              productId: item.productId,
              quantity: -Number(item.quantity), // Negative to decrease stock
              movementType: StockTransactionType.ADJUSTMENT, // Using ADJUSTMENT for returns
              referenceType: "PURCHASE_RETURN",
              referenceId: purchaseReturn.id,
              remarks: `Purchase return - ${purchaseReturn.returnNumber}${item.reason ? ` (${item.reason})` : ""}`,
              userId,
            },
            tx,
          );

          // Record financial event (reverse cost - negative COST_PURCHASE or use COST_ADJUSTMENT)
          const itemCost = Number(item.costPrice) * item.quantity;
          await this.financialEventService.recordAdjustmentCost(
            tenantClient,
            {
              amount: itemCost, // This reduces the cost (will be subtracted in profit calculation)
              productId: item.productId,
              referenceType: "PURCHASE_RETURN",
              referenceId: purchaseReturn.id,
            },
            tx,
          );

          return returnItem;
        }),
      );

      return { purchaseReturn, returnItems };
    });

    // Log audit trail
    await this.auditService.log(
      tenantClient,
      userId,
      "USER",
      "PurchaseReturn",
      result.purchaseReturn.id,
      "CREATE",
      undefined,
      result.purchaseReturn,
    );

    this.logger.log(
      `Purchase return created successfully: ${result.purchaseReturn.id}`,
    );

    return {
      ...result.purchaseReturn,
      items: result.returnItems,
      purchaseOrder,
    };
  }

  async remove(tenantClient: PrismaClient, id: string, userId: string) {
    const prisma = this.getPrisma(tenantClient);
    const purchaseOrder = await prisma.purchaseOrder.findUnique({
      where: { id },
      include: {
        payments: true,
        returns: true,
        stockTransactions: true,
      },
    });

    if (!purchaseOrder) {
      throw new NotFoundException("Purchase order not found");
    }

    // Disallow deleting orders that have already affected stock flow
    if (
      purchaseOrder.status === "RECEIVED" ||
      purchaseOrder.status === "PARTIAL"
    ) {
      throw new BadRequestException(
        "Cannot delete a received or partially received purchase order",
      );
    }

    // Disallow deleting orders that have any payments recorded
    const hasPayments =
      Number(purchaseOrder.amountPaid ?? 0) > 0 ||
      (purchaseOrder.payments?.length ?? 0) > 0;

    if (hasPayments) {
      throw new BadRequestException(
        "Cannot delete a purchase order that has payments. Reverse or adjust payments instead.",
      );
    }

    // Disallow deleting orders that have purchase returns
    if ((purchaseOrder.returns?.length ?? 0) > 0) {
      throw new BadRequestException(
        "Cannot delete a purchase order that has purchase returns. Delete or void the returns first.",
      );
    }

    // Extra safety: ensure there are no linked stock transactions
    if ((purchaseOrder.stockTransactions?.length ?? 0) > 0) {
      throw new BadRequestException(
        "Cannot delete a purchase order that has linked stock transactions. Use returns or stock adjustments instead.",
      );
    }

    await prisma.purchaseOrder.delete({
      where: { id },
    });

    // Log audit trail
    await this.auditService.log(
      tenantClient,
      userId,
      "USER",
      "PurchaseOrder",
      id,
      "DELETE",
      purchaseOrder,
      undefined,
    );

    this.logger.log(`Purchase order deleted: ${id}`);

    return { message: "Purchase order deleted successfully" };
  }

  private async generateOrderNumber(prisma: PrismaClient): Promise<string> {
    const count = await prisma.purchaseOrder.count();
    return `PO-${String(count + 1).padStart(6, "0")}`;
  }

  async updatePayment(
    tenantClient: PrismaClient,
    id: string,
    updatePaymentDto: UpdatePaymentDto,
    userId: string,
  ) {
    const prisma = this.getPrisma(tenantClient);
    const purchaseOrder = await prisma.purchaseOrder.findUnique({
      where: { id },
      include: { supplier: true },
    });

    if (!purchaseOrder) {
      throw new NotFoundException("Purchase order not found");
    }

    const { amount, paymentStatus, paymentReference, paymentNotes } =
      updatePaymentDto;
    const paymentMethod = updatePaymentDto.paymentMethod ?? PaymentMethod.CASH;
    const currentAmountPaid = Number(purchaseOrder.amountPaid);
    const newAmountPaid = currentAmountPaid + amount;
    const totalAmount = Number(purchaseOrder.totalAmount);

    // Validate payment amount
    if (newAmountPaid > totalAmount) {
      throw new BadRequestException("Payment amount exceeds total amount");
    }

    // Determine payment status if not provided
    let finalPaymentStatus = paymentStatus;
    if (!finalPaymentStatus) {
      if (newAmountPaid >= totalAmount) {
        finalPaymentStatus = "PAID";
      } else if (newAmountPaid > 0) {
        finalPaymentStatus = "PARTIAL";
      } else {
        finalPaymentStatus = "PENDING";
      }
    }

    const updatedPurchaseOrder = await prisma.$transaction(async (tx) => {
      // Create payment record
      await tx.purchasePayment.create({
        data: {
          purchaseOrderId: id,
          amount: amount,
          paymentMethod,
          referenceNumber: updatePaymentDto.paymentReference,
          notes: updatePaymentDto.paymentNotes,
          processedBy: userId,
        },
      });

      // Update purchase order
      return await tx.purchaseOrder.update({
        where: { id },
        data: {
          amountPaid: newAmountPaid,
          paymentStatus: finalPaymentStatus,
          updatedAt: new Date(),
        },
        include: {
          supplier: {
            select: {
              id: true,
              name: true,
              contactPerson: true,
              email: true,
              phone: true,
            },
          },
          items: {
            include: {
              product: {
                select: {
                  id: true,
                  name: true,
                  sku: true,
                },
              },
            },
          },
          creator: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
        },
      });
    });

    // Log audit trail
    await this.auditService.log(
      tenantClient,
      userId,
      "USER",
      "PurchaseOrder",
      id,
      "UPDATE_PAYMENT",
      {
        previousAmountPaid: currentAmountPaid,
        paymentAmount: amount,
        newAmountPaid: newAmountPaid,
        paymentStatus: finalPaymentStatus,
        paymentReference,
        paymentNotes,
      },
      updatedPurchaseOrder,
    );

    this.logger.log(
      `Payment updated for purchase order ${id}: ${amount} (Total paid: ${newAmountPaid})`,
    );

    if (paymentMethod === PaymentMethod.CASH && amount > 0) {
      const locationId = await this.resolveCashLocationId(prisma, id);
      if (locationId) {
        try {
          await this.cashInHandService.createTransaction(
            tenantClient,
            {
              locationId,
              type: CashTransactionType.PAYMENT_OUT,
              amount,
              description: `Purchase payment - ${purchaseOrder.orderNumber}`,
              reference: purchaseOrder.orderNumber,
              referenceType: "PURCHASE_ORDER",
              transactionDate: new Date().toISOString(),
            },
            userId,
          );
        } catch (cashError) {
          this.logger.error(
            `Failed to create cash transaction for purchase payment ${id}: ${cashError?.message}`,
          );
        }
      } else {
        this.logger.warn(
          `No location found when recording cash deduction for purchase order ${id}`,
        );
      }
    }

    return updatedPurchaseOrder;
  }

  async getPaymentHistory(tenantClient: PrismaClient, id: string) {
    const prisma = this.getPrisma(tenantClient);
    const purchaseOrder = await prisma.purchaseOrder.findUnique({
      where: { id },
      select: {
        id: true,
        orderNumber: true,
        totalAmount: true,
        amountPaid: true,
        paymentStatus: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    if (!purchaseOrder) {
      throw new NotFoundException("Purchase order not found");
    }

    // For now, we'll return the current payment info
    // In a full implementation, you might want to track individual payment transactions
    return {
      purchaseOrderId: purchaseOrder.id,
      orderNumber: purchaseOrder.orderNumber,
      totalAmount: purchaseOrder.totalAmount,
      amountPaid: purchaseOrder.amountPaid,
      remainingAmount:
        Number(purchaseOrder.totalAmount) - Number(purchaseOrder.amountPaid),
      paymentStatus: purchaseOrder.paymentStatus,
      lastUpdated: purchaseOrder.updatedAt,
    };
  }

  async findAllReturns(tenantClient: PrismaClient, queryDto: any) {
    const prisma = this.getPrisma(tenantClient);
    try {
      this.logger.log("Finding all purchase returns with query:", queryDto);

      const {
        page = 1,
        limit = 20,
        search,
        status,
        supplierId,
        startDate,
        endDate,
      } = queryDto;
      const pageNum = parseInt(String(page), 10);
      const limitNum = parseInt(String(limit), 10);
      const skip = (pageNum - 1) * limitNum;

      const where: any = {};

      if (search) {
        where.OR = [
          { returnNumber: { contains: search, mode: "insensitive" } },
          { remarks: { contains: search, mode: "insensitive" } },
          {
            purchaseOrder: {
              orderNumber: { contains: search, mode: "insensitive" },
            },
          },
        ];
      }

      if (status) {
        where.status = status;
      }

      if (supplierId) {
        where.purchaseOrder = { supplierId };
      }

      if (startDate || endDate) {
        where.createdAt = {};
        if (startDate) where.createdAt.gte = new Date(startDate);
        if (endDate) where.createdAt.lte = new Date(endDate);
      }

      this.logger.log("Where clause:", JSON.stringify(where, null, 2));

      const [returns, total] = await Promise.all([
        prisma.purchaseReturn.findMany({
          where,
          include: {
            purchaseOrder: {
              include: {
                supplier: {
                  select: {
                    id: true,
                    name: true,
                    contactPerson: true,
                    email: true,
                    phone: true,
                  },
                },
              },
            },
            supplier: {
              select: {
                id: true,
                name: true,
                contactPerson: true,
                email: true,
                phone: true,
              },
            },
            items: {
              include: {
                product: {
                  select: {
                    id: true,
                    name: true,
                    sku: true,
                  },
                },
              },
            },
            creator: {
              select: {
                id: true,
                name: true,
                email: true,
              },
            },
          },
          orderBy: { createdAt: "desc" },
          skip,
          take: limitNum,
        }),
        prisma.purchaseReturn.count({ where }),
      ]);

      this.logger.log(`Found ${returns.length} returns out of ${total} total`);

      return {
        data: returns,
        total,
        page: pageNum,
        limit: limitNum,
        totalPages: Math.ceil(total / limitNum),
      };
    } catch (error) {
      this.logger.error("Error in findAllReturns:", error);
      throw error;
    }
  }

  async approvePurchaseReturn(
    tenantClient: PrismaClient,
    returnId: string,
    userId: string,
  ) {
    const prisma = this.getPrisma(tenantClient);
    try {
      this.logger.log(
        `Approving purchase return ${returnId} by user ${userId}`,
      );

      // Check if return exists and is in PENDING status
      const purchaseReturn = await prisma.purchaseReturn.findUnique({
        where: { id: returnId },
        include: {
          items: {
            include: {
              product: true,
            },
          },
        },
      });

      if (!purchaseReturn) {
        throw new Error("Purchase return not found");
      }

      if (purchaseReturn.status !== "PENDING") {
        throw new Error(
          `Cannot approve return with status ${purchaseReturn.status}. Only PENDING returns can be approved.`,
        );
      }

      // Update return status to APPROVED
      const updatedReturn = await prisma.purchaseReturn.update({
        where: { id: returnId },
        data: {
          status: "APPROVED",
          updatedAt: new Date(),
        },
        include: {
          purchaseOrder: {
            include: {
              supplier: true,
            },
          },
          items: {
            include: {
              product: true,
            },
          },
          creator: true,
        },
      });

      this.logger.log(`Purchase return ${returnId} approved successfully`);

      return {
        message: "Purchase return approved successfully",
        data: updatedReturn,
      };
    } catch (error) {
      this.logger.error(`Error approving purchase return ${returnId}:`, error);
      throw error;
    }
  }

  async rejectPurchaseReturn(
    tenantClient: PrismaClient,
    returnId: string,
    userId: string,
  ) {
    const prisma = this.getPrisma(tenantClient);
    try {
      this.logger.log(
        `Rejecting purchase return ${returnId} by user ${userId}`,
      );

      // Check if return exists and is in PENDING status
      const purchaseReturn = await prisma.purchaseReturn.findUnique({
        where: { id: returnId },
      });

      if (!purchaseReturn) {
        throw new Error("Purchase return not found");
      }

      if (purchaseReturn.status !== "PENDING") {
        throw new Error(
          `Cannot reject return with status ${purchaseReturn.status}. Only PENDING returns can be rejected.`,
        );
      }

      // Update return status to REJECTED
      const updatedReturn = await prisma.purchaseReturn.update({
        where: { id: returnId },
        data: {
          status: "REJECTED",
          updatedAt: new Date(),
        },
        include: {
          purchaseOrder: {
            include: {
              supplier: true,
            },
          },
          items: {
            include: {
              product: true,
            },
          },
          creator: true,
        },
      });

      this.logger.log(`Purchase return ${returnId} rejected successfully`);

      return {
        message: "Purchase return rejected successfully",
        data: updatedReturn,
      };
    } catch (error) {
      this.logger.error(`Error rejecting purchase return ${returnId}:`, error);
      throw error;
    }
  }

  async completePurchaseReturn(
    tenantClient: PrismaClient,
    returnId: string,
    userId: string,
  ) {
    const prisma = this.getPrisma(tenantClient);
    try {
      this.logger.log(
        `Completing purchase return ${returnId} by user ${userId}`,
      );

      // Check if return exists and is in APPROVED status
      const purchaseReturn = await prisma.purchaseReturn.findUnique({
        where: { id: returnId },
      });

      if (!purchaseReturn) {
        throw new Error("Purchase return not found");
      }

      if (purchaseReturn.status !== "APPROVED") {
        throw new Error(
          `Cannot complete return with status ${purchaseReturn.status}. Only APPROVED returns can be completed.`,
        );
      }

      // Update return status to COMPLETED
      const updatedReturn = await prisma.purchaseReturn.update({
        where: { id: returnId },
        data: {
          status: "COMPLETED",
          updatedAt: new Date(),
        },
        include: {
          purchaseOrder: {
            include: {
              supplier: true,
            },
          },
          items: {
            include: {
              product: true,
            },
          },
          creator: true,
        },
      });

      this.logger.log(`Purchase return ${returnId} completed successfully`);

      const refundValue = Number(purchaseReturn.totalAmount);
      if (refundValue > 0) {
        const locationId = await this.resolveCashLocationId(
          prisma,
          purchaseReturn.purchaseOrderId,
        );
        if (locationId) {
          try {
            await this.cashInHandService.createTransaction(
              tenantClient,
              {
                locationId,
                type: CashTransactionType.ADJUSTMENT,
                amount: refundValue,
                description: `Purchase return refund - ${purchaseReturn.returnNumber}`,
                reference: purchaseReturn.returnNumber,
                referenceType: "PURCHASE_RETURN",
                transactionDate: new Date().toISOString(),
              },
              userId,
            );
          } catch (cashError) {
            this.logger.error(
              `Failed to create cash transaction for purchase return ${returnId}: ${cashError?.message}`,
            );
          }
        } else {
          this.logger.warn(
            `No location found when recording cash addition for purchase return ${returnId}`,
          );
        }
      }

      return {
        message: "Purchase return marked as completed successfully",
        data: updatedReturn,
      };
    } catch (error) {
      this.logger.error(`Error completing purchase return ${returnId}:`, error);
      throw error;
    }
  }

  private async generateReturnNumber(prisma: PrismaClient): Promise<string> {
    const count = await prisma.purchaseReturn.count();
    return `PR-${String(count + 1).padStart(6, "0")}`;
  }

  private async resolveCashLocationId(
    prisma: PrismaClient,
    purchaseOrderId?: string,
  ): Promise<string | null> {
    if (purchaseOrderId) {
      const stockTransaction = await prisma.stockTransaction.findFirst({
        where: {
          purchaseOrderId,
          OR: [
            { toLocationId: { not: null } },
            { fromLocationId: { not: null } },
          ],
        },
        orderBy: { createdAt: "asc" },
        select: {
          toLocationId: true,
          fromLocationId: true,
        },
      });

      if (stockTransaction?.toLocationId) {
        return stockTransaction.toLocationId;
      }
      if (stockTransaction?.fromLocationId) {
        return stockTransaction.fromLocationId;
      }
    }

    const fallbackLocation = await prisma.location.findFirst({
      orderBy: { createdAt: "asc" },
      select: { id: true },
    });

    return fallbackLocation?.id ?? null;
  }

  async generatePDF(
    tenantClient: PrismaClient,
    tenantId: string,
    purchaseOrderId: string,
  ): Promise<Buffer> {
    const prisma = this.getPrisma(tenantClient);

    // Get purchase order with all relations
    const purchaseOrder = await prisma.purchaseOrder.findUnique({
      where: { id: purchaseOrderId },
      include: {
        supplier: true,
        items: {
          include: {
            product: {
              include: {
                uom: true,
              },
            },
          },
        },
        creator: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    });

    if (!purchaseOrder) {
      throw new NotFoundException("Purchase order not found");
    }

    // Get branding name and invoice settings
    let brandingName = "Malind Tech";
    try {
      const tenant = await this.masterPrisma.tenant.findUnique({
        where: { id: tenantId },
        select: { brandingName: true, name: true },
      });
      brandingName =
        tenant?.brandingName?.trim() || tenant?.name || "Malind Tech";
    } catch (error) {
      this.logger.warn("Failed to get branding name, using default");
    }

    const invoiceSettings =
      await this.invoiceSettingsService.getSettings(tenantClient);

    // Create PDF document
    const doc = new PDFDocument({
      size: "A4",
      margin: 50,
      info: {
        Title: "Purchase Order Invoice",
        Author: brandingName,
        Subject: `Purchase Order ${purchaseOrder.orderNumber}`,
      },
    });

    const chunks: Buffer[] = [];
    doc.on("data", (chunk) => chunks.push(chunk));

    // Header
    doc
      .fontSize(24)
      .font("Helvetica-Bold")
      .text(brandingName, { align: "center" });
    doc.moveDown(0.5);
    doc
      .fontSize(14)
      .font("Helvetica")
      .text("Purchase Order Invoice", { align: "center" });
    doc.moveDown(1);

    // Company info and order details
    const startY = doc.y;
    doc.fontSize(10).font("Helvetica-Bold").text("From:", 50, startY);
    doc.font("Helvetica").text(brandingName, 50, startY + 15);
    doc.text("Inventory Management System", 50, startY + 30);

    // Order details on the right
    doc.font("Helvetica-Bold").text("Order Details:", 350, startY);
    doc
      .font("Helvetica")
      .text(`Order #: ${purchaseOrder.orderNumber}`, 350, startY + 15);
    doc.text(
      `Date: ${new Date(purchaseOrder.orderDate).toLocaleDateString()}`,
      350,
      startY + 30,
    );
    if (purchaseOrder.expectedDate) {
      doc.text(
        `Expected: ${new Date(purchaseOrder.expectedDate).toLocaleDateString()}`,
        350,
        startY + 45,
      );
    }
    doc.text(`Status: ${purchaseOrder.status}`, 350, startY + 60);
    doc.text(`Payment: ${purchaseOrder.paymentStatus}`, 350, startY + 75);

    doc.moveDown(2);

    // Supplier info
    doc.font("Helvetica-Bold").fontSize(12).text("Bill To:", 50);
    doc.moveDown(0.5);
    doc.font("Helvetica").fontSize(10);
    doc.text(purchaseOrder.supplier.name, 50);
    if (purchaseOrder.supplier.contactPerson) {
      doc.text(`Contact: ${purchaseOrder.supplier.contactPerson}`, 50);
    }
    if (purchaseOrder.supplier.email) {
      doc.text(`Email: ${purchaseOrder.supplier.email}`, 50);
    }
    if (purchaseOrder.supplier.phone) {
      doc.text(`Phone: ${purchaseOrder.supplier.phone}`, 50);
    }
    if (purchaseOrder.supplier.address) {
      doc.text(`Address: ${purchaseOrder.supplier.address}`, 50);
    }

    doc.moveDown(1.5);

    // Items table
    doc.font("Helvetica-Bold").fontSize(12).text("Order Items:", 50);
    doc.moveDown(0.5);

    // Table header
    const tableTop = doc.y;
    doc.font("Helvetica-Bold").fontSize(9);
    doc.text("#", 50, tableTop);
    doc.text("Product", 70, tableTop);
    doc.text("SKU", 250, tableTop);
    doc.text("Qty", 320, tableTop);
    doc.text("Cost Price", 370, tableTop);
    doc.text("Total", 450, tableTop);

    // Draw line under header
    doc
      .moveTo(50, tableTop + 15)
      .lineTo(550, tableTop + 15)
      .stroke();

    // Table rows
    let currentY = tableTop + 25;
    purchaseOrder.items.forEach((item, index) => {
      if (currentY > 700) {
        doc.addPage();
        currentY = 50;
      }

      doc.font("Helvetica").fontSize(9);
      doc.text(String(index + 1), 50, currentY);
      doc.text(item.product.name, 70, currentY, { width: 170 });
      doc.text(item.product.sku, 250, currentY, { width: 60 });
      doc.text(`${item.quantity} ${item.product.uom.symbol}`, 320, currentY, {
        width: 40,
      });
      doc.text(`Rs. ${Number(item.costPrice).toFixed(2)}`, 370, currentY, {
        width: 70,
        align: "right",
      });
      doc.text(`Rs. ${Number(item.totalPrice).toFixed(2)}`, 450, currentY, {
        width: 100,
        align: "right",
      });

      currentY += 20;
    });

    doc.moveDown(1);

    // Summary
    const summaryY = doc.y;
    doc
      .font("Helvetica-Bold")
      .fontSize(12)
      .text("Order Summary:", 350, summaryY);
    doc.moveDown(0.5);

    const subtotal = purchaseOrder.items.reduce(
      (sum, item) => sum + Number(item.totalPrice),
      0,
    );
    doc.font("Helvetica").fontSize(10);
    doc.text(`Subtotal: Rs. ${subtotal.toFixed(2)}`, 350, doc.y, {
      align: "right",
    });

    const amountPaid = Number(purchaseOrder.amountPaid);
    if (amountPaid > 0) {
      doc.text(`Amount Paid: Rs. ${amountPaid.toFixed(2)}`, 350, doc.y + 15, {
        align: "right",
      });
      const balance = subtotal - amountPaid;
      if (balance > 0) {
        doc
          .font("Helvetica-Bold")
          .text(`Balance Due: Rs. ${balance.toFixed(2)}`, 350, doc.y + 15, {
            align: "right",
          });
      }
    }

    doc.font("Helvetica-Bold").fontSize(12);
    doc.text(`Total: Rs. ${subtotal.toFixed(2)}`, 350, doc.y + 15, {
      align: "right",
    });

    // Footer
    doc.font("Helvetica").fontSize(8);
    const footerY = 750;
    doc.text("Thank you for your business!", 50, footerY, {
      align: "center",
      width: 500,
    });
    doc.text(`Generated on ${new Date().toLocaleString()}`, 50, footerY + 15, {
      align: "center",
      width: 500,
    });

    doc.end();

    return new Promise<Buffer>((resolve, reject) => {
      doc.on("end", () => {
        resolve(Buffer.concat(chunks));
      });
      doc.on("error", reject);
    });
  }
}
