import { BadRequestException, Injectable } from '@nestjs/common';
import { Prisma, PrismaClient } from '@prisma/client';
import { PaginationDto } from '../common/dto/pagination.dto';
import { createPaginatedResponse, getPaginationParams } from '../common/utils/pagination.helper';

@Injectable()
export class StockBalancesService {
  private getPrisma(tenantClient?: PrismaClient | Prisma.TransactionClient) {
    if (!tenantClient) {
      throw new BadRequestException('Tenant context is required for stock balance operations');
    }

    return tenantClient;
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

    const [stockBalances, total] = await Promise.all([
      prisma.stockBalance.findMany({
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
              reorderLevel: true,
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
        orderBy: [
          { product: { name: 'asc' } },
          { location: { name: 'asc' } },
        ],
        skip,
        take,
      }),
      prisma.stockBalance.count({ where }),
    ]);

    return createPaginatedResponse(stockBalances, total, pageNumber, limitNumber);
  }

  async findOne(tenantClient: PrismaClient, productId: string, locationId: string) {
    const prisma = this.getPrisma(tenantClient);
    return prisma.stockBalance.findUnique({
      where: {
        productId_locationId: {
          productId,
          locationId,
        },
      },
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
            reorderLevel: true,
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
    });
  }

  async getReorderAlerts(tenantClient: PrismaClient) {
    const prisma = this.getPrisma(tenantClient);
    // Get all stock balances with their products
    const stockBalances = await prisma.stockBalance.findMany({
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
            reorderLevel: true,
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
      orderBy: [
        { product: { name: 'asc' } },
        { location: { name: 'asc' } },
      ],
    });

    // Filter balances where quantity is less than reorder level
    return stockBalances.filter(balance => balance.quantity < balance.product.reorderLevel);
  }

  async getTotalStock(tenantClient: PrismaClient, productId: string) {
    const prisma = this.getPrisma(tenantClient);
    const balances = await prisma.stockBalance.findMany({
      where: { productId },
    });

    return balances.reduce((total, balance) => total + balance.quantity, 0);
  }

  async getLocationStock(tenantClient: PrismaClient, locationId: string) {
    const prisma = this.getPrisma(tenantClient);

    return prisma.stockBalance.findMany({
      where: { locationId },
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
            reorderLevel: true,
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
      orderBy: { product: { name: 'asc' } },
    });
  }
}
