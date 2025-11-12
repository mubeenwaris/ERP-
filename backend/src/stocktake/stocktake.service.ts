import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';
import { StockTransactionsService } from '../stock-transactions/stock-transactions.service';
import { CreateStocktakeDto } from './dto/create-stocktake.dto';
import { PaginationDto } from '../common/dto/pagination.dto';
import { createPaginatedResponse, getPaginationParams } from '../common/utils/pagination.helper';

@Injectable()
export class StocktakeService {
  constructor(
    private stockTransactionsService: StockTransactionsService,
  ) {}

  private getPrisma(tenantClient?: PrismaClient): PrismaClient {
    if (!tenantClient) {
      throw new BadRequestException('Tenant context is required for stocktake operations');
    }

    return tenantClient;
  }

  async create(tenantClient: PrismaClient, createStocktakeDto: CreateStocktakeDto, userId: string) {
    const prisma = this.getPrisma(tenantClient);
    const { productId, locationId, countedQuantity, remarks } = createStocktakeDto;

    // Validate product exists
    const product = await prisma.product.findUnique({
      where: { id: productId },
    });

    if (!product) {
      throw new NotFoundException('Product not found');
    }

    // Validate location exists
    const location = await prisma.location.findUnique({
      where: { id: locationId },
    });

    if (!location) {
      throw new NotFoundException('Location not found');
    }

    // Get current system quantity
    const currentBalance = await prisma.stockBalance.findUnique({
      where: {
        productId_locationId: {
          productId,
          locationId,
        },
      },
    });

    const systemQuantity = currentBalance ? currentBalance.quantity : 0;
    const adjustment = countedQuantity - systemQuantity;

    // Validate counted quantity
    if (countedQuantity < 0) {
      throw new BadRequestException('Counted quantity cannot be negative');
    }

    // Execute stocktake in a database transaction
    return prisma.$transaction(async (tx) => {
      // Create stocktake record
      const stocktake = await tx.stocktake.create({
        data: {
          productId,
          locationId,
          countedQuantity,
          systemQuantity,
          adjustment,
          performedBy: userId,
        },
      });

      // If there's an adjustment, create a stock transaction
      if (adjustment !== 0) {
        const transactionRemarks = remarks 
          ? `Stocktake adjustment - System: ${systemQuantity}, Counted: ${countedQuantity}. Notes: ${remarks}`
          : `Stocktake adjustment - System: ${systemQuantity}, Counted: ${countedQuantity}`;
          
        await this.stockTransactionsService.create(
          tenantClient,
          {
            productId,
            fromLocationId: locationId,
            type: 'ADJUSTMENT',
            quantity: adjustment,
            referenceNo: `ST-${stocktake.id.slice(-8)}`,
            remarks: transactionRemarks,
          },
          userId,
          tx,
        );
      }

      return stocktake;
    });
  }

  async findAll(
    tenantClient: PrismaClient,
    paginationDto: PaginationDto,
    productId?: string,
    locationId?: string
  ) {
    const prisma = this.getPrisma(tenantClient);
    const { page = 1, limit = 10 } = paginationDto;
    const pageNumber = Number(page) || 1;
    const limitNumber = Number(limit) || 10;
    const { skip, take } = getPaginationParams(pageNumber, limitNumber);
    
    const where: any = {};
    
    if (productId) {
      where.productId = productId;
    }
    
    if (locationId) {
      where.locationId = locationId;
    }

    const [stocktakes, total] = await Promise.all([
      prisma.stocktake.findMany({
        where,
        include: {
          product: {
            select: {
              id: true,
              name: true,
              sku: true,
              uom: {
                select: {
                  symbol: true
                }
              },
            },
          },
          location: {
            select: {
              id: true,
              name: true,
              type: true,
            },
          },
          performer: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take,
      }),
      prisma.stocktake.count({ where }),
    ]);

    return createPaginatedResponse(stocktakes, total, pageNumber, limitNumber);
  }

  async findOne(tenantClient: PrismaClient, id: string) {
    const prisma = this.getPrisma(tenantClient);
    const stocktake = await prisma.stocktake.findUnique({
      where: { id },
      include: {
        product: {
          select: {
            id: true,
            name: true,
            sku: true,
            uom: {
              select: {
                symbol: true
              }
            },
          },
        },
        location: {
          select: {
            id: true,
            name: true,
            type: true,
          },
        },
        performer: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    });

    if (!stocktake) {
      throw new NotFoundException('Stocktake not found');
    }

    return stocktake;
  }

  async getStocktakeSummary(tenantClient: PrismaClient, locationId?: string) {
    const prisma = this.getPrisma(tenantClient);
    const where: any = {};
    
    if (locationId) {
      where.locationId = locationId;
    }

    const stocktakes = await prisma.stocktake.findMany({
      where,
      include: {
        product: {
          select: {
            id: true,
            name: true,
            sku: true,
            uom: {
              select: {
                symbol: true
              }
            },
          },
        },
        location: {
          select: {
            id: true,
            name: true,
            type: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    const summary = {
      totalCount: stocktakes.length,
      adjustments: stocktakes.filter(s => s.adjustment !== 0).length,
      totalAdjustment: stocktakes.reduce((sum, s) => sum + s.adjustment, 0),
      recentStocktakes: stocktakes.slice(0, 10),
    };

    return summary;
  }
}
