import { Test, TestingModule } from "@nestjs/testing";
import { LocationsService } from "./locations.service";
import { ConflictException, NotFoundException } from "@nestjs/common";
import { PrismaClient } from "@prisma/client";
import { CreateLocationDto } from "./dto/create-location.dto";

describe("LocationsService - Validation Tests", () => {
  let service: LocationsService;
  let mockTenantClient: any;
  const userId = "test-user-id";

  beforeEach(async () => {
    mockTenantClient = {
      location: {
        findFirst: jest.fn(),
        findUnique: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
        delete: jest.fn(),
        deleteMany: jest.fn(),
        findMany: jest.fn(),
        count: jest.fn(),
      },
      stockBalance: {
        findMany: jest.fn(),
      },
    } as any;

    const module: TestingModule = await Test.createTestingModule({
      providers: [LocationsService],
    }).compile();

    service = module.get<LocationsService>(LocationsService);
  });

  describe("Location Name Uniqueness", () => {
    it("should reject duplicate location name", async () => {
      const createDto: CreateLocationDto = {
        name: "Main Warehouse",
      };

      mockTenantClient.location.findFirst.mockResolvedValue({
        id: "existing-id",
        name: "Main Warehouse",
      } as any);

      await expect(
        service.create(mockTenantClient, createDto, userId),
      ).rejects.toThrow(ConflictException);
    });

    it("should create location with unique name", async () => {
      const createDto: CreateLocationDto = {
        name: "New Warehouse",
      };

      mockTenantClient.location.findFirst.mockResolvedValue(null);
      mockTenantClient.location.create.mockResolvedValue({
        id: "location-id",
        ...createDto,
        createdAt: new Date(),
        updatedAt: new Date(),
      } as any);

      const result = await service.create(mockTenantClient, createDto, userId);

      expect(result.name).toBe(createDto.name);
    });
  });

  describe("Location Deletion Validation", () => {
    it("should reject deletion when location has stock balances", async () => {
      const locationId = "location-id";

      mockTenantClient.location.findUnique.mockResolvedValue({
        id: locationId,
        name: "Main Warehouse",
      } as any);

      mockTenantClient.stockBalance.findMany.mockResolvedValue([
        { id: "stock-1", productId: "product-1", quantity: 100 },
      ] as any);

      await expect(
        service.remove(mockTenantClient, locationId),
      ).rejects.toThrow(ConflictException);
    });

    it("should allow deletion when location has no stock", async () => {
      const locationId = "location-id";

      mockTenantClient.location.findUnique.mockResolvedValue({
        id: locationId,
        name: "Empty Warehouse",
      } as any);

      mockTenantClient.stockBalance.findMany.mockResolvedValue([]);
      mockTenantClient.location.delete.mockResolvedValue({
        id: locationId,
      } as any);

      const result = await service.remove(mockTenantClient, locationId);

      expect(result.message).toBe("Location deleted successfully");
    });
  });
});
