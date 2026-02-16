import { Test, TestingModule } from "@nestjs/testing";
import { DashboardService } from "./dashboard.service";
import { CacheService } from "../common/services/cache.service";

describe("DashboardService", () => {
  let service: DashboardService;
  let cacheService: CacheService;
  let mockPrismaClient: any;
  const tenantId = "test-tenant-id";

  beforeEach(async () => {
    mockPrismaClient = {
      sale: {
        aggregate: jest.fn(),
      },
      product: {
        count: jest.fn(),
        findMany: jest.fn().mockResolvedValue([]),
      },
      stockBalance: {
        aggregate: jest.fn(),
      },
      purchaseOrder: {
        count: jest.fn(),
        aggregate: jest.fn(),
      },
      supplier: {
        count: jest.fn(),
      },
      productionOrder: {
        count: jest.fn(),
        aggregate: jest.fn(),
      },
      qualityControl: {
        count: jest.fn(),
        findMany: jest.fn(),
      },
      wasteManagement: {
        aggregate: jest.fn(),
      },
      financialEvent: {
        aggregate: jest.fn(),
      },
      stockLedger: {
        findMany: jest.fn().mockResolvedValue([]),
      },
    } as any;

    const mockCacheService = {
      get: jest.fn(),
      set: jest.fn(),
      del: jest.fn(),
      generateKey: jest.fn().mockReturnValue("cache-key"),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        DashboardService,
        {
          provide: CacheService,
          useValue: mockCacheService,
        },
      ],
    }).compile();

    service = module.get<DashboardService>(DashboardService);
    cacheService = module.get<CacheService>(CacheService);
  });

  it("should be defined", () => {
    expect(service).toBeDefined();
  });

  describe("getDashboardMetrics", () => {
    it("should return complete dashboard metrics", async () => {
      (cacheService.get as jest.Mock).mockResolvedValue(null);

      mockPrismaClient.sale.aggregate.mockResolvedValue({
        _sum: { totalAmount: 10000 },
      });
      mockPrismaClient.purchaseOrder.aggregate.mockResolvedValue({
        _sum: { totalAmount: 3000 },
      });
      mockPrismaClient.financialEvent.aggregate.mockResolvedValue({
        _sum: { amount: 1000 },
      });
      mockPrismaClient.product.count.mockResolvedValue(100);
      mockPrismaClient.stockBalance.aggregate.mockResolvedValue({
        _sum: { quantity: 1000 },
      });
      mockPrismaClient.purchaseOrder.count.mockResolvedValue(5);
      mockPrismaClient.supplier.count.mockResolvedValue(50);

      const result = await service.getDashboardMetrics(
        mockPrismaClient,
        tenantId,
      );

      expect(result).toHaveProperty("totalRevenue", 10000);
      expect(result).toHaveProperty("totalCost");
      expect(result).toHaveProperty("netProfit");
      expect(result).toHaveProperty("totalProducts", 100);
      expect(result).toHaveProperty("totalSuppliers", 50);
      expect(cacheService.set).toHaveBeenCalled();
    });

    it("should return cached metrics if available", async () => {
      const cachedData = { totalRevenue: 5000 };
      (cacheService.get as jest.Mock).mockResolvedValue(cachedData);

      const result = await service.getDashboardMetrics(
        mockPrismaClient,
        tenantId,
      );

      expect(result).toEqual(cachedData);
      expect(mockPrismaClient.sale.aggregate).not.toHaveBeenCalled();
    });
  });

  describe("getFactoryDashboardMetrics", () => {
    it("should return factory metrics", async () => {
      mockPrismaClient.productionOrder.count.mockResolvedValue(10);
      mockPrismaClient.productionOrder.aggregate.mockResolvedValue({
        _sum: { completedQuantity: 500 },
      });
      mockPrismaClient.wasteManagement.aggregate.mockResolvedValue({
        _sum: { quantity: 50 },
      });
      mockPrismaClient.qualityControl.count.mockResolvedValue(20);

      const result = await service.getFactoryDashboardMetrics(
        mockPrismaClient,
        tenantId,
      );

      expect(result).toHaveProperty("totalProductionOrders", 10);
      expect(result).toHaveProperty("totalProductionQuantity", 500);
      expect(result).toHaveProperty("totalWaste", 50);
      expect(result).toHaveProperty("totalQualityInspections", 20);
    });
  });
});
