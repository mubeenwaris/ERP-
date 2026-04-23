import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from "@nestjs/common";
import { BOMRepository } from "./bom.repository";
import { CreateBOMDto, UpdateBOMDto } from "./dto/bom.dto";
import { PrismaClient } from "@prisma/client";

@Injectable()
export class BOMService {
  constructor(private readonly bomRepository: BOMRepository) {}

  async create(
    tenantClient: PrismaClient,
    createDto: CreateBOMDto,
    tenantId: string,
    userId?: string,
  ) {
    // Validate product exists
    const product = await tenantClient.product.findFirst({
      where: {
        id: createDto.productId,
        deletedAt: null,
      },
    });

    if (!product) {
      throw new NotFoundException("Product not found");
    }

    // Check if version already exists for this product
    const existing = await this.bomRepository.findByProductAndVersion(
      tenantClient,
      createDto.productId,
      createDto.version,
      tenantId,
    );

    if (existing) {
      throw new BadRequestException(
        `BOM version ${createDto.version} already exists for this product`,
      );
    }

    // Generate BOM number if not provided
    if (!createDto.bomNumber) {
      createDto.bomNumber = await this.generateBOMNumber(
        tenantClient,
        tenantId,
      );
    }

    // Generate BOM number if not provided
    if (!createDto.bomNumber) {
      createDto.bomNumber = await this.generateBOMNumber(
        tenantClient,
        tenantId,
      );
    }

    // If this is set as active, deactivate other BOMs for this product
    if (createDto.isActive) {
      await tenantClient.bOM.updateMany({
        where: {
          productId: createDto.productId,
          tenantId,
          isActive: true,
        },
        data: {
          isActive: false,
        },
      });
    }

    return this.bomRepository.create(tenantClient, {
      bomNumber: createDto.bomNumber,
      productId: createDto.productId,
      version: createDto.version,
      name: createDto.name,
      description: createDto.description,
      isActive: createDto.isActive,
      tenantId,
      createdById: userId,
      items: createDto.items,
    });
  }

  async findAll(tenantClient: PrismaClient, tenantId: string, filters: any) {
    return this.bomRepository.findAll(tenantClient, tenantId, filters);
  }

  async findOne(tenantClient: PrismaClient, id: string, tenantId: string) {
    const bom = await this.bomRepository.findOne(tenantClient, id, tenantId);
    if (!bom) {
      throw new NotFoundException("BOM not found");
    }
    return bom;
  }

  async update(
    tenantClient: PrismaClient,
    id: string,
    updateDto: UpdateBOMDto,
    tenantId: string,
  ) {
    const existing = await this.findOne(tenantClient, id, tenantId);

    // If setting as active, deactivate other BOMs for this product
    if (updateDto.isActive === true) {
      await tenantClient.bOM.updateMany({
        where: {
          productId: existing.productId,
          tenantId,
          isActive: true,
          id: { not: id },
        },
        data: {
          isActive: false,
        },
      });
    }

    const updateData: any = { ...updateDto };

    // Handle items update if provided
    if (updateDto.items) {
      // Delete existing items
      await tenantClient.bOMItem.deleteMany({
        where: {
          bomId: id,
        },
      });

      // Create new items
      updateData.items = {
        create: updateDto.items,
      };
    }

    return this.bomRepository.update(tenantClient, id, updateData, tenantId);
  }

  async remove(tenantClient: PrismaClient, id: string, tenantId: string) {
    const existing = await this.findOne(tenantClient, id, tenantId);

    // If it's already soft-deleted (archived), perform a hard delete
    if (existing.deletedAt) {
      return this.bomRepository.hardDelete(tenantClient, id, tenantId);
    }

    return this.bomRepository.remove(tenantClient, id, tenantId);
  }

  async validateForProduction(
    tenantClient: PrismaClient,
    productId: string,
    tenantId: string,
  ) {
    return this.bomRepository.validateBOMForProduction(
      tenantClient,
      productId,
      tenantId,
    );
  }

  private async generateBOMNumber(
    tenantClient: PrismaClient,
    tenantId: string,
  ): Promise<string> {
    const date = new Date();
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");

    const count = await tenantClient.bOM.count({
      where: {
        tenantId,
        createdAt: {
          gte: new Date(year, date.getMonth(), 1),
          lt: new Date(year, date.getMonth() + 1, 1),
        },
      },
    });

    return `BOM-${year}${month}-${String(count + 1).padStart(4, "0")}`;
  }
}
