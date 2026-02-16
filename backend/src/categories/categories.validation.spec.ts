import { Test, TestingModule } from "@nestjs/testing";
import { CategoriesService } from "./categories.service";
import { ConflictException, NotFoundException } from "@nestjs/common";
import { PrismaClient } from "@prisma/client";
import { CreateCategoryDto } from "./dto/create-category.dto";

describe("CategoriesService - Validation Tests", () => {
  let service: CategoriesService;
  let mockTenantClient: any;
  const userId = "test-user-id";

  beforeEach(async () => {
    mockTenantClient = {
      category: {
        findFirst: jest.fn(),
        findUnique: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
        delete: jest.fn(),
        findMany: jest.fn(),
        count: jest.fn(),
      },
      product: {
        count: jest.fn(),
      },
    } as any;

    const module: TestingModule = await Test.createTestingModule({
      providers: [CategoriesService],
    }).compile();

    service = module.get<CategoriesService>(CategoriesService);
  });

  describe("Category Name Uniqueness", () => {
    it("should reject duplicate category name (case insensitive)", async () => {
      const createDto: CreateCategoryDto = {
        name: "Electronics",
      };

      // Existing category with same name (case insensitive)
      mockTenantClient.category.findFirst.mockResolvedValue({
        id: "existing-id",
        name: "electronics", // Different case
      } as any);

      await expect(
        service.create(mockTenantClient, createDto, userId),
      ).rejects.toThrow(ConflictException);
    });

    it("should create category with unique name", async () => {
      const createDto: CreateCategoryDto = {
        name: "New Category",
      };

      mockTenantClient.category.findFirst.mockResolvedValue(null);
      mockTenantClient.category.create.mockResolvedValue({
        id: "category-id",
        ...createDto,
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      } as any);

      const result = await service.create(mockTenantClient, createDto, userId);

      expect(result.name).toBe(createDto.name);
    });
  });

  describe("Category Update Validation", () => {
    it("should reject updating to duplicate category name", async () => {
      const categoryId = "category-id";
      const updateDto = {
        name: "Duplicate Name",
      };

      const existingCategory = {
        id: categoryId,
        name: "Old Name",
      };

      mockTenantClient.category.findUnique.mockResolvedValue(
        existingCategory as any,
      );

      // Another category with the new name
      mockTenantClient.category.findFirst.mockResolvedValue({
        id: "other-category-id",
        name: "Duplicate Name",
      } as any);

      await expect(
        service.update(mockTenantClient, categoryId, updateDto, userId),
      ).rejects.toThrow(ConflictException);
    });

    it("should allow updating to same name (self)", async () => {
      const categoryId = "category-id";
      const updateDto = {
        name: "Same Name",
      };

      const existingCategory = {
        id: categoryId,
        name: "Same Name",
      };

      mockTenantClient.category.findUnique.mockResolvedValue(
        existingCategory as any,
      );
      mockTenantClient.category.findFirst.mockResolvedValue(null); // No other category with this name
      mockTenantClient.category.update.mockResolvedValue({
        ...existingCategory,
        ...updateDto,
      } as any);

      const result = await service.update(
        mockTenantClient,
        categoryId,
        updateDto,
        userId,
      );

      expect(result).toBeDefined();
    });
  });

  describe("Category Not Found", () => {
    it("should throw NotFoundException when updating non-existent category", async () => {
      const categoryId = "non-existent-id";
      const updateDto = { name: "New Name" };

      mockTenantClient.category.findUnique.mockResolvedValue(null);

      await expect(
        service.update(mockTenantClient, categoryId, updateDto, userId),
      ).rejects.toThrow(NotFoundException);
    });
  });
});
