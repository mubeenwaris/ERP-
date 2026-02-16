import {
  BadRequestException,
  Injectable,
  NotFoundException,
  Logger,
  ConflictException,
} from "@nestjs/common";
import { Prisma, PrismaClient } from "@prisma/client";
import { CreateBrokerDto } from "./dto/create-broker.dto";
import { UpdateBrokerDto } from "./dto/update-broker.dto";
import { AssignProductsDto } from "./dto/assign-products.dto";
import { AssignTerritoriesDto } from "./dto/assign-territories.dto";

@Injectable()
export class BrokersService {
  private readonly logger = new Logger(BrokersService.name);

  private getPrisma(tenantClient?: PrismaClient): PrismaClient {
    if (!tenantClient) {
      throw new BadRequestException(
        "Tenant context is required for broker operations",
      );
    }
    return tenantClient;
  }

  async create(
    tenantClient: PrismaClient,
    createBrokerDto: CreateBrokerDto,
    userId: string,
  ) {
    const prisma = this.getPrisma(tenantClient);

    // Check for duplicate email if provided
    if (createBrokerDto.email) {
      const existingBroker = await prisma.broker.findFirst({
        where: {
          email: createBrokerDto.email,
          deletedAt: null,
        },
      });
      if (existingBroker) {
        throw new ConflictException("Broker with this email already exists");
      }
    }

    // Generate broker code
    const brokerCode = await this.generateBrokerCode(prisma);

    const broker = await prisma.broker.create({
      data: {
        ...createBrokerDto,
        brokerCode,
        createdBy: userId,
      },
      include: {
        zone: true,
        brokerProducts: {
          include: {
            product: true,
            category: true,
          },
        },
        brokerTerritories: true,
      },
    });

    this.logger.log(`Broker created: ${broker.id} by user ${userId}`);
    return broker;
  }

  async findAll(tenantClient: PrismaClient, filters?: any) {
    const prisma = this.getPrisma(tenantClient);

    const where: any = {
      deletedAt: null,
    };

    if (filters?.status) {
      where.status = filters.status;
    }

    if (filters?.zoneId) {
      where.zoneId = filters.zoneId;
    }

    if (filters?.search) {
      where.OR = [
        { name: { contains: filters.search, mode: "insensitive" } },
        { brokerCode: { contains: filters.search, mode: "insensitive" } },
        { email: { contains: filters.search, mode: "insensitive" } },
      ];
    }

    return prisma.broker.findMany({
      where,
      include: {
        zone: true,
        brokerProducts: {
          include: {
            product: {
              select: {
                id: true,
                name: true,
                sku: true,
              },
            },
            category: {
              select: {
                id: true,
                name: true,
              },
            },
          },
        },
        brokerTerritories: true,
        _count: {
          select: {
            sales: true,
            commissions: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });
  }

  async findOne(tenantClient: PrismaClient, id: string) {
    const prisma = this.getPrisma(tenantClient);

    const broker = await prisma.broker.findUnique({
      where: { id },
      include: {
        zone: true,
        brokerProducts: {
          include: {
            product: {
              select: {
                id: true,
                name: true,
                sku: true,
                stockBalances: {
                  select: {
                    quantity: true,
                  },
                },
              },
            },
            category: {
              select: {
                id: true,
                name: true,
              },
            },
          },
        },
        brokerTerritories: true,
        commissions: {
          include: {
            sale: {
              select: {
                id: true,
                saleNumber: true,
                saleDate: true,
                totalAmount: true,
                customer: {
                  select: {
                    id: true,
                    name: true,
                  },
                },
              },
            },
            invoice: {
              select: {
                id: true,
                invoiceNumber: true,
              },
            },
          },
          orderBy: { createdAt: "desc" },
          take: 20,
        },
        _count: {
          select: {
            sales: true,
            commissions: true,
          },
        },
      },
    });

    if (!broker || broker.deletedAt) {
      throw new NotFoundException(`Broker with ID ${id} not found`);
    }

    return broker;
  }

  async update(
    tenantClient: PrismaClient,
    id: string,
    updateBrokerDto: UpdateBrokerDto,
    userId: string,
  ) {
    const prisma = this.getPrisma(tenantClient);

    await this.findOne(tenantClient, id);

    // Check for duplicate email if being updated
    if (updateBrokerDto.email) {
      const existingBroker = await prisma.broker.findFirst({
        where: {
          email: updateBrokerDto.email,
          id: { not: id },
          deletedAt: null,
        },
      });
      if (existingBroker) {
        throw new ConflictException("Broker with this email already exists");
      }
    }

    const broker = await prisma.broker.update({
      where: { id },
      data: {
        ...updateBrokerDto,
        updatedBy: userId,
      },
      include: {
        zone: true,
        brokerProducts: {
          include: {
            product: true,
          },
        },
        brokerTerritories: true,
      },
    });

    this.logger.log(`Broker updated: ${id} by user ${userId}`);
    return broker;
  }

  async remove(tenantClient: PrismaClient, id: string, userId: string) {
    const prisma = this.getPrisma(tenantClient);

    await this.findOne(tenantClient, id);

    // Soft delete
    const broker = await prisma.broker.update({
      where: { id },
      data: {
        deletedAt: new Date(),
        updatedBy: userId,
        isActive: false,
      },
    });

    this.logger.log(`Broker deleted: ${id} by user ${userId}`);
    return broker;
  }

  async assignProducts(
    tenantClient: PrismaClient,
    brokerId: string,
    assignProductsDto: AssignProductsDto,
    userId: string,
  ) {
    const prisma = this.getPrisma(tenantClient);

    await this.findOne(tenantClient, brokerId);

    // Validate products - either productId OR productName must be provided
    for (const productDto of assignProductsDto.products) {
      // Check if productId is a valid non-empty string
      const hasValidProductId =
        productDto.productId !== null &&
        productDto.productId !== undefined &&
        typeof productDto.productId === "string" &&
        productDto.productId.trim().length > 0;

      if (hasValidProductId) {
        // Validate inventory product exists
        const product = await prisma.product.findUnique({
          where: { id: productDto.productId },
        });

        if (!product) {
          throw new NotFoundException(
            `Product ${productDto.productId} not found`,
          );
        }
      } else {
        // For manual products, productName is required
        if (
          !productDto.productName ||
          productDto.productName.trim().length === 0
        ) {
          throw new BadRequestException(
            "Either a valid productId or productName must be provided",
          );
        }
      }
    }

    // Delete existing assignments
    await prisma.brokerProduct.deleteMany({
      where: { brokerId },
    });

    // Create new assignments
    await prisma.brokerProduct.createMany({
      data: assignProductsDto.products.map((p) => ({
        brokerId,
        productId: p.productId || null,
        categoryId: p.categoryId || null,
        commissionRate: p.commissionRate
          ? new Prisma.Decimal(p.commissionRate)
          : null,
        // Manual product fields
        productName: p.productName || null,
        price: p.price ? new Prisma.Decimal(p.price) : null,
        quantity: p.quantity || null,
      })),
    });

    this.logger.log(
      `Products assigned to broker ${brokerId} by user ${userId}`,
    );
    return this.findOne(tenantClient, brokerId);
  }

  async assignTerritories(
    tenantClient: PrismaClient,
    brokerId: string,
    assignTerritoriesDto: AssignTerritoriesDto,
    userId: string,
  ) {
    const prisma = this.getPrisma(tenantClient);

    await this.findOne(tenantClient, brokerId);

    // Delete existing territories
    await prisma.brokerTerritory.deleteMany({
      where: { brokerId },
    });

    // Create new territories
    await prisma.brokerTerritory.createMany({
      data: assignTerritoriesDto.territories.map((t) => ({
        brokerId,
        zoneId: t.zoneId,
        areaName: t.areaName,
        city: t.city,
        region: t.region,
      })),
    });

    this.logger.log(
      `Territories assigned to broker ${brokerId} by user ${userId}`,
    );
    return this.findOne(tenantClient, brokerId);
  }

  async getSuggestedBroker(
    tenantClient: PrismaClient,
    productId: string,
    customerArea?: string,
  ) {
    const prisma = this.getPrisma(tenantClient);

    // 1. Try to find brokers matching BOTH product AND area
    const where: any = {
      isActive: true,
      status: "ACTIVE",
      deletedAt: null,
      brokerProducts: { some: { productId, isActive: true } },
    };

    if (customerArea) {
      where.brokerTerritories = {
        some: {
          areaName: { contains: customerArea, mode: "insensitive" },
          isActive: true,
        },
      };
    }

    let brokers = await prisma.broker.findMany({
      where,
      include: {
        brokerProducts: { where: { productId } },
        brokerTerritories: true,
      },
      take: 5,
    });

    // 2. Fallback: Match by Product only if no matches for both
    if (brokers.length === 0) {
      brokers = await prisma.broker.findMany({
        where: {
          isActive: true,
          status: "ACTIVE",
          deletedAt: null,
          brokerProducts: { some: { productId, isActive: true } },
        },
        include: {
          brokerProducts: { where: { productId } },
          brokerTerritories: true,
        },
        take: 5,
      });
    }

    // 3. Fallback: Match by Area only if still no matches
    if (brokers.length === 0 && customerArea) {
      brokers = await prisma.broker.findMany({
        where: {
          isActive: true,
          status: "ACTIVE",
          deletedAt: null,
          brokerTerritories: {
            some: {
              areaName: { contains: customerArea, mode: "insensitive" },
              isActive: true,
            },
          },
        },
        include: {
          brokerProducts: true,
          brokerTerritories: true,
        },
        take: 5,
      });
    }

    return brokers;
  }

  async calculateCommission(tenantClient: PrismaClient, saleId: string) {
    const prisma = this.getPrisma(tenantClient);

    const sale = await prisma.sale.findUnique({
      where: { id: saleId },
      include: {
        broker: {
          include: {
            brokerProducts: true,
          },
        },
        saleItems: true,
      },
    });

    if (!sale || !sale.brokerId) {
      return null;
    }

    let totalCommissionAmount = 0;
    const brokerProductMap = new Map(
      sale.broker.brokerProducts.map((bp) => [bp.productId, bp]),
    );

    // If sale has a specific rate, use it as priority fallback
    const defaultRate =
      sale.brokerCommissionRate !== null
        ? Number(sale.brokerCommissionRate)
        : Number(sale.broker.commissionRate);

    for (const item of sale.saleItems) {
      const brokerProduct = brokerProductMap.get(item.productId);
      let itemRate = defaultRate;

      if (brokerProduct && brokerProduct.commissionRate !== null) {
        itemRate = Number(brokerProduct.commissionRate);
      }

      const itemSubtotal = Number(item.lineSubtotal || 0);
      totalCommissionAmount += (itemSubtotal * itemRate) / 100;
    }

    // Check if commission already exists
    const existing = await prisma.brokerCommission.findFirst({
      where: { saleId },
    });

    if (existing) {
      return existing;
    }

    // Create commission record
    const commission = await prisma.brokerCommission.create({
      data: {
        brokerId: sale.brokerId,
        saleId: sale.id,
        invoiceId: sale.invoiceId,
        saleAmount: sale.totalAmount,
        commissionRate: defaultRate, // Store the primary rate applied
        commissionAmount: new Prisma.Decimal(totalCommissionAmount),
        status: "PENDING",
        accruedDate: new Date(),
      },
    });

    this.logger.log(
      `Commission calculated for sale ${saleId}: ${totalCommissionAmount} (Method: Itemized)`,
    );
    return commission;
  }

  async getCommissions(tenantClient: PrismaClient, filters?: any) {
    const prisma = this.getPrisma(tenantClient);

    const where: any = {};

    if (filters?.brokerId) {
      where.brokerId = filters.brokerId;
    }

    if (filters?.status) {
      where.status = filters.status;
    }

    if (filters?.startDate || filters?.endDate) {
      where.accruedDate = {};
      if (filters.startDate) {
        where.accruedDate.gte = new Date(filters.startDate);
      }
      if (filters.endDate) {
        where.accruedDate.lte = new Date(filters.endDate);
      }
    }

    return prisma.brokerCommission.findMany({
      where,
      include: {
        broker: {
          select: {
            id: true,
            brokerCode: true,
            name: true,
          },
        },
        sale: {
          include: {
            customer: {
              select: {
                id: true,
                name: true,
              },
            },
          },
        },
        invoice: {
          select: {
            id: true,
            invoiceNumber: true,
          },
        },
      },
      orderBy: { accruedDate: "desc" },
    });
  }

  async approveCommission(
    tenantClient: PrismaClient,
    commissionId: string,
    userId: string,
  ) {
    const prisma = this.getPrisma(tenantClient);

    const commission = await prisma.brokerCommission.update({
      where: { id: commissionId },
      data: {
        status: "APPROVED",
        approvedDate: new Date(),
        approvedBy: userId,
        payableDate: new Date(),
      },
    });

    this.logger.log(`Commission approved: ${commissionId} by user ${userId}`);
    return commission;
  }

  async payCommission(
    tenantClient: PrismaClient,
    commissionId: string,
    paidAmount: number,
    paymentReference: string,
    userId: string,
  ) {
    const prisma = this.getPrisma(tenantClient);

    const commission = await prisma.brokerCommission.update({
      where: { id: commissionId },
      data: {
        status: "PAID",
        paidDate: new Date(),
        paidAmount: new Prisma.Decimal(paidAmount),
        paymentReference,
      },
    });

    this.logger.log(`Commission paid: ${commissionId} by user ${userId}`);
    return commission;
  }

  async getBrokerPerformance(
    tenantClient: PrismaClient,
    brokerId: string,
    startDate?: Date,
    endDate?: Date,
  ) {
    const prisma = this.getPrisma(tenantClient);

    // Handle 'all' or empty string for global performance summary
    if (!brokerId || brokerId === "all" || brokerId === "undefined") {
      const where: any = {};
      if (startDate || endDate) {
        where.saleDate = {};
        if (startDate) where.saleDate.gte = startDate;
        if (endDate) where.saleDate.lte = endDate;
      }

      const sales = await prisma.sale.findMany({
        where: { ...where, brokerId: { not: null } },
        include: { customer: { select: { id: true, name: true } } },
      });

      const totalSales = sales.reduce(
        (sum, sale) => sum + Number(sale.totalAmount),
        0,
      );

      const brokers = await prisma.broker.findMany({
        where: { deletedAt: null },
      });
      const totalTarget = brokers.reduce(
        (sum, b) => sum + Number(b.salesTarget || 0),
        0,
      );

      const commissions = await prisma.brokerCommission.aggregate({
        where: {
          ...(startDate || endDate ? { accruedDate: where.saleDate } : {}),
        },
        _sum: { commissionAmount: true, paidAmount: true },
      });

      const paidAmount = Number(commissions._sum.paidAmount || 0);
      const totalComm = Number(commissions._sum.commissionAmount || 0);

      return {
        broker: { name: "All Brokers", brokerCode: "ALL" },
        salesCount: sales.length,
        totalSales,
        salesTarget: totalTarget,
        achievement: totalTarget > 0 ? (totalSales / totalTarget) * 100 : 0,
        totalCommission: totalComm,
        paidCommission: paidAmount,
        pendingCommission: totalComm - paidAmount,
        sales: sales.slice(0, 20), // Return recent sales for the summary
      };
    }

    const broker = await this.findOne(tenantClient, brokerId);

    const where: any = {
      brokerId,
    };

    if (startDate || endDate) {
      where.saleDate = {};
      if (startDate) {
        where.saleDate.gte = startDate;
      }
      if (endDate) {
        where.saleDate.lte = endDate;
      }
    }

    const sales = await prisma.sale.findMany({
      where: { ...where },
      include: {
        saleItems: true,
        customer: {
          select: {
            id: true,
            name: true,
          },
        },
        brokerCommissions: true,
      },
    });

    const totalSales = sales.reduce(
      (sum, sale) => sum + Number(sale.totalAmount),
      0,
    );
    const totalCommission = await prisma.brokerCommission.aggregate({
      where: {
        brokerId,
        ...(startDate || endDate
          ? {
              accruedDate: where.saleDate,
            }
          : {}),
      },
      _sum: {
        commissionAmount: true,
      },
    });

    const paidCommission = await prisma.brokerCommission.aggregate({
      where: {
        brokerId,
        status: "PAID",
        ...(startDate || endDate
          ? {
              accruedDate: where.saleDate,
            }
          : {}),
      },
      _sum: {
        commissionAmount: true,
      },
    });

    return {
      broker,
      salesCount: sales.length,
      totalSales,
      salesTarget: Number(broker.salesTarget || 0),
      achievement:
        broker.salesTarget && Number(broker.salesTarget) > 0
          ? (totalSales / Number(broker.salesTarget)) * 100
          : 0,
      totalCommission: Number(totalCommission._sum.commissionAmount || 0),
      paidCommission: Number(paidCommission._sum.commissionAmount || 0),
      pendingCommission:
        Number(totalCommission._sum.commissionAmount || 0) -
        Number(paidCommission._sum.commissionAmount || 0),
      sales,
    };
  }

  private async generateBrokerCode(prisma: PrismaClient): Promise<string> {
    const count = await prisma.broker.count({
      where: { deletedAt: null },
    });
    return `BRK-${String(count + 1).padStart(5, "0")}`;
  }
}
