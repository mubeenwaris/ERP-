import { Test, TestingModule } from "@nestjs/testing";
import { UOMsService } from "./uoms.service";
import { ConflictException, NotFoundException } from "@nestjs/common";
import { PrismaClient } from "@prisma/client";
import { CreateUOMDto } from "./dto/create-uom.dto";

describe("UOMsService - Validation Tests", () => {
  let service: UOMsService;
  let mockTenantClient: any;
  const userId = "test-user-id";

  beforeEach(async () => {
    mockTenantClient = {
      uOM: {
        findUnique: jest.fn(),
        findFirst: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
        delete: jest.fn(),
        findMany: jest.fn(),
        count: jest.fn(),
      },
    } as any;

    const module: TestingModule = await Test.createTestingModule({
      providers: [UOMsService],
    }).compile();

    service = module.get<UOMsService>(UOMsService);
  });

  describe("UOM Symbol Uniqueness", () => {
    it("should reject duplicate UOM symbol", async () => {
      const createDto: CreateUOMDto = {
        name: "Kilograms",
        symbol: "kg",
      };

      mockTenantClient.uOM.findUnique.mockResolvedValue({
        id: "existing-uom-id",
        symbol: "kg",
      } as any);

      await expect(
        service.create(mockTenantClient, createDto, userId),
      ).rejects.toThrow(ConflictException);
    });

    it("should create UOM with unique symbol", async () => {
      const createDto: CreateUOMDto = {
        name: "New Unit",
        symbol: "nu",
      };

      mockTenantClient.uOM.findUnique.mockResolvedValue(null);
      mockTenantClient.uOM.create.mockResolvedValue({
        id: "uom-id",
        ...createDto,
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      } as any);

      const result = await service.create(mockTenantClient, createDto, userId);

      expect(result.symbol).toBe(createDto.symbol);
    });
  });

  describe("UOM Update Validation", () => {
    it("should reject updating to duplicate symbol", async () => {
      const uomId = "uom-id";
      const updateDto = {
        symbol: "duplicate-symbol",
      };

      const existingUOM = {
        id: uomId,
        symbol: "old-symbol",
      };

      mockTenantClient.uOM.findUnique.mockResolvedValueOnce(existingUOM as any);
      mockTenantClient.uOM.findUnique.mockResolvedValueOnce({
        id: "other-uom-id",
        symbol: "duplicate-symbol",
      } as any);

      await expect(
        service.update(mockTenantClient, uomId, updateDto, userId),
      ).rejects.toThrow(ConflictException);
    });
  });

  describe("UOM Deletion Validation", () => {
    it("should reject deletion when UOM is used by products", async () => {
      const uomId = "uom-id";

      mockTenantClient.uOM.findUnique.mockResolvedValue({
        id: uomId,
        name: "Kilograms",
        symbol: "kg",
        _count: {
          products: 5, // Has 5 products using this UOM
        },
      } as any);

      await expect(service.remove(mockTenantClient, uomId)).rejects.toThrow(
        ConflictException,
      );
    });

    it("should allow deletion when UOM has no products", async () => {
      const uomId = "uom-id";

      mockTenantClient.uOM.findUnique.mockResolvedValue({
        id: uomId,
        name: "Unused Unit",
        symbol: "uu",
        _count: {
          products: 0,
        },
      } as any);

      mockTenantClient.uOM.delete.mockResolvedValue({
        id: uomId,
      } as any);

      const result = await service.remove(mockTenantClient, uomId);

      expect(result.message).toBe("UOM deleted successfully");
    });
  });
});
