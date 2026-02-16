import { Injectable, Logger, Inject } from "@nestjs/common";
import { PrismaClient, Prisma } from "@prisma/client";
import { CacheService } from "../common/services/cache.service";

@Injectable()
export class DashboardService {
  private readonly logger = new Logger(DashboardService.name);

  constructor(private readonly cacheService: CacheService) {}

  async getDashboardMetrics(tenantClient: PrismaClient, tenantId: string) {
    const cacheKey = this.cacheService.generateKey("dashboard", tenantId);
    const cached = await this.cacheService.get(cacheKey);
    if (cached) {
      return cached;
    }

    try {
      const [
        totalRevenue,
        totalCost,
        totalProducts,
        totalStockQuantity,
        totalStockValue,
        pendingPurchases,
        completedPurchases,
        totalSuppliers,
        lowStockAlerts,
      ] = await Promise.all([
        // Total Revenue (from completed sales)
        tenantClient.sale
          .aggregate({
            where: {
              status: "COMPLETED",
            },
            _sum: {
              totalAmount: true,
            },
          })
          .catch(() => ({ _sum: { totalAmount: null } })),

        // Total Cost (from purchases + production costs)
        this.getTotalCost(tenantClient).catch(() => 0),

        // Total Products
        tenantClient.product
          .count({
            where: {
              deletedAt: null,
              isActive: true,
            },
          })
          .catch(() => 0),

        // Total Stock Quantity
        tenantClient.stockBalance
          .aggregate({
            _sum: {
              quantity: true,
            },
          })
          .catch(() => ({ _sum: { quantity: null } })),

        // Total Stock Value (using FIFO/Moving Avg from ledgers)
        this.getTotalStockValue(tenantClient).catch(() => 0),

        // Pending Purchases
        tenantClient.purchaseOrder
          .count({
            where: {
              status: "PENDING",
            },
          })
          .catch(() => 0),

        // Completed Purchases
        tenantClient.purchaseOrder
          .count({
            where: {
              status: "RECEIVED",
            },
          })
          .catch(() => 0),

        // Total Suppliers
        tenantClient.supplier
          .count({
            where: {
              isActive: true,
            },
          })
          .catch(() => 0),

        // Low Stock Alerts
        this.getLowStockAlerts(tenantClient).catch(() => 0),
      ]);

      const revenue = Number(totalRevenue._sum?.totalAmount || 0);
      const cost = totalCost;
      const netProfit = revenue - cost;

      const result = {
        totalRevenue: revenue,
        totalCost: cost,
        netProfit,
        profitMargin: revenue > 0 ? (netProfit / revenue) * 100 : 0,
        totalProducts: totalProducts,
        totalStockQuantity: Number(totalStockQuantity._sum?.quantity || 0),
        totalStockValue: totalStockValue,
        pendingPurchases,
        completedPurchases,
        totalSuppliers,
        lowStockAlerts,
      };

      // Cache for 5 minutes
      await this.cacheService.set(cacheKey, result, 300);
      return result;
    } catch (error) {
      this.logger.error("Error fetching dashboard metrics", error);
      // Return default values on error
      return {
        totalRevenue: 0,
        totalCost: 0,
        netProfit: 0,
        profitMargin: 0,
        totalProducts: 0,
        totalStockQuantity: 0,
        totalStockValue: 0,
        pendingPurchases: 0,
        completedPurchases: 0,
        totalSuppliers: 0,
        lowStockAlerts: 0,
      };
    }
  }

  async getFactoryDashboardMetrics(
    tenantClient: PrismaClient,
    tenantId: string,
    plantId?: string,
  ) {
    const where: Prisma.ProductionOrderWhereInput = {
      tenantId,
    };
    if (plantId) {
      where.plantId = plantId;
    }

    const [
      totalProductionOrders,
      inProgressOrders,
      completedOrders,
      totalProductionQuantity,
      totalWaste,
      totalQualityInspections,
      passedInspections,
      failedInspections,
    ] = await Promise.all([
      tenantClient.productionOrder.count({ where }),
      tenantClient.productionOrder.count({
        where: { ...where, status: "IN_PROGRESS" },
      }),
      tenantClient.productionOrder.count({
        where: { ...where, status: "COMPLETED" },
      }),
      tenantClient.productionOrder.aggregate({
        where: { ...where, status: "COMPLETED" },
        _sum: { completedQuantity: true },
      }),
      this.getTotalWaste(tenantClient, tenantId, plantId),
      tenantClient.qualityControl.count({
        where: plantId
          ? {
              product: {
                productionOrders: {
                  some: {
                    plantId,
                    tenantId,
                  },
                },
              },
            }
          : { tenantId },
      }),
      tenantClient.qualityControl.count({
        where: {
          qualityStatus: "PASSED",
          ...(plantId
            ? {
                product: {
                  productionOrders: {
                    some: {
                      plantId,
                      tenantId,
                    },
                  },
                },
              }
            : { tenantId }),
        },
      }),
      tenantClient.qualityControl.count({
        where: {
          qualityStatus: "FAILED",
          ...(plantId
            ? {
                product: {
                  productionOrders: {
                    some: {
                      plantId,
                      tenantId,
                    },
                  },
                },
              }
            : { tenantId }),
        },
      }),
    ]);

    return {
      totalProductionOrders,
      inProgressOrders,
      completedOrders,
      totalProductionQuantity: Number(
        totalProductionQuantity._sum.completedQuantity || 0,
      ),
      totalWaste,
      totalQualityInspections,
      passedInspections,
      failedInspections,
      qualityPassRate:
        totalQualityInspections > 0
          ? (passedInspections / totalQualityInspections) * 100
          : 0,
    };
  }

  private async getTotalCost(tenantClient: PrismaClient): Promise<number> {
    const [purchaseCost, productionCost, wasteCost] = await Promise.all([
      tenantClient.purchaseOrder.aggregate({
        where: {
          status: "RECEIVED",
        },
        _sum: {
          totalAmount: true,
        },
      }),
      tenantClient.financialEvent.aggregate({
        where: {
          type: "COST_PRODUCTION",
        },
        _sum: {
          amount: true,
        },
      }),
      tenantClient.financialEvent.aggregate({
        where: {
          type: "COST_WASTE",
        },
        _sum: {
          amount: true,
        },
      }),
    ]);

    return (
      Number(purchaseCost._sum.totalAmount || 0) +
      Number(productionCost._sum.amount || 0) +
      Number(wasteCost._sum.amount || 0)
    );
  }

  private async getTotalStockValue(
    tenantClient: PrismaClient,
  ): Promise<number> {
    // Use stock ledger to calculate valuation (FIFO + Moving Avg)
    const stockLedgers = await tenantClient.stockLedger.findMany({
      where: {
        closingQty: {
          gt: 0,
        },
      },
      include: {
        product: true,
      },
    });

    // Calculate using product cost price and closing quantity
    let totalValue = 0;
    for (const ledger of stockLedgers) {
      const costPrice = Number(ledger.product.costPrice || 0);
      const quantity = Number(ledger.closingQty || 0);
      totalValue += costPrice * quantity;
    }

    return totalValue;
  }

  private async getLowStockAlerts(tenantClient: PrismaClient): Promise<number> {
    try {
      const products = await tenantClient.product.findMany({
        where: {
          deletedAt: null,
          isActive: true,
        },
        include: {
          stockBalances: true,
        },
      });

      let alertCount = 0;
      for (const product of products) {
        const totalStock = (product.stockBalances || []).reduce(
          (sum, balance) => sum + Number(balance.quantity || 0),
          0,
        );
        const minStock = Number(product.minStock || 0);
        if (totalStock <= minStock && totalStock > 0) {
          alertCount++;
        }
      }

      return alertCount;
    } catch (error) {
      this.logger.warn("Error calculating low stock alerts", error);
      return 0;
    }
  }

  private async getTotalWaste(
    tenantClient: PrismaClient,
    tenantId: string,
    plantId?: string,
  ): Promise<number> {
    const where: Prisma.WasteManagementWhereInput = {
      tenantId,
      deletedAt: null,
    };
    if (plantId) {
      where.plantId = plantId;
    }

    const wasteAggregate = await tenantClient.wasteManagement.aggregate({
      where,
      _sum: {
        quantity: true,
      },
    });

    return Number(wasteAggregate._sum.quantity || 0);
  }
}
