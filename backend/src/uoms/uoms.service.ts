import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
  ConflictException,
} from "@nestjs/common";
import { PrismaClient } from "@prisma/client";
import { CreateUOMDto } from "./dto/create-uom.dto";
import { UpdateUOMDto } from "./dto/update-uom.dto";
import { PaginationDto } from "../common/dto/pagination.dto";
import {
  createPaginatedResponse,
  getPaginationParams,
} from "../common/utils/pagination.helper";

@Injectable()
export class UOMsService {
  private readonly logger = new Logger(UOMsService.name);

  private getPrisma(tenantClient?: PrismaClient): PrismaClient {
    if (!tenantClient) {
      throw new BadRequestException(
        "Tenant context is required for UOM operations",
      );
    }

    return tenantClient;
  }

  async create(
    tenantClient: PrismaClient,
    createUOMDto: CreateUOMDto,
    userId?: string,
  ) {
    const prisma = this.getPrisma(tenantClient);
    this.logger.log(
      `Creating UOM: ${createUOMDto.name} (${createUOMDto.symbol})`,
    );

    // Check if UOM with this symbol already exists
    const existingUOM = await prisma.uOM.findUnique({
      where: { symbol: createUOMDto.symbol },
    });

    if (existingUOM) {
      throw new ConflictException("UOM with this symbol already exists");
    }

    const uom = await prisma.uOM.create({
      data: {
        ...createUOMDto,
        createdById: userId || null,
        updatedById: userId || null,
      },
    });

    this.logger.log(`UOM created successfully: ${uom.id}`);
    return uom;
  }

  async findAll(tenantClient: PrismaClient, paginationDto: PaginationDto) {
    const prisma = this.getPrisma(tenantClient);
    const { page = 1, limit = 10 } = paginationDto;
    const { skip, take } = getPaginationParams(page, limit);

    this.logger.log("Fetching all UOMs");

    const [uoms, total] = await Promise.all([
      prisma.uOM.findMany({
        where: { isActive: true },
        orderBy: { name: "asc" },
        include: {
          _count: {
            select: {
              products: {
                where: { isActive: true },
              },
            },
          },
        },
        skip,
        take,
      }),
      prisma.uOM.count({ where: { isActive: true } }),
    ]);

    // Transform to include product count
    const uomsWithCount = uoms.map((uom) => ({
      id: uom.id,
      name: uom.name,
      symbol: uom.symbol,
      description: uom.description,
      isActive: uom.isActive,
      createdAt: uom.createdAt,
      updatedAt: uom.updatedAt,
      productCount: uom._count.products,
    }));

    this.logger.log(
      `Found ${total} total UOMs, returning ${uomsWithCount.length} for page ${page}`,
    );
    return createPaginatedResponse(uomsWithCount, total, page, limit);
  }

  async findOne(tenantClient: PrismaClient, id: string) {
    const prisma = this.getPrisma(tenantClient);
    this.logger.log(`Finding UOM: ${id}`);

    const uom = await prisma.uOM.findUnique({
      where: { id },
      include: {
        _count: {
          select: {
            products: {
              where: { isActive: true },
            },
          },
        },
      },
    });

    if (!uom) {
      throw new NotFoundException("UOM not found");
    }

    return {
      id: uom.id,
      name: uom.name,
      symbol: uom.symbol,
      description: uom.description,
      isActive: uom.isActive,
      createdAt: uom.createdAt,
      updatedAt: uom.updatedAt,
      productCount: uom._count.products,
    };
  }

  async update(
    tenantClient: PrismaClient,
    id: string,
    updateUOMDto: UpdateUOMDto,
    userId?: string,
  ) {
    const prisma = this.getPrisma(tenantClient);
    this.logger.log(`Updating UOM: ${id}`);

    // Check if UOM exists
    const existingUOM = await prisma.uOM.findUnique({
      where: { id },
    });

    if (!existingUOM) {
      throw new NotFoundException("UOM not found");
    }

    // If updating symbol, check if new symbol already exists
    if (updateUOMDto.symbol && updateUOMDto.symbol !== existingUOM.symbol) {
      const symbolExists = await prisma.uOM.findUnique({
        where: { symbol: updateUOMDto.symbol },
      });

      if (symbolExists) {
        throw new ConflictException("UOM with this symbol already exists");
      }
    }

    const uom = await prisma.uOM.update({
      where: { id },
      data: {
        ...updateUOMDto,
        updatedById: userId || null,
      },
      include: {
        _count: {
          select: {
            products: {
              where: { isActive: true },
            },
          },
        },
      },
    });

    this.logger.log(`UOM updated successfully: ${id}`);
    return {
      id: uom.id,
      name: uom.name,
      symbol: uom.symbol,
      description: uom.description,
      isActive: uom.isActive,
      createdAt: uom.createdAt,
      updatedAt: uom.updatedAt,
      productCount: uom._count.products,
    };
  }

  async remove(tenantClient: PrismaClient, id: string) {
    const prisma = this.getPrisma(tenantClient);
    this.logger.log(`Deleting UOM: ${id}`);

    // Check if UOM exists
    const existingUOM = await prisma.uOM.findUnique({
      where: { id },
      include: {
        _count: {
          select: {
            products: {
              where: { isActive: true },
            },
          },
        },
      },
    });

    if (!existingUOM) {
      throw new NotFoundException("UOM not found");
    }

    // Check if UOM is being used by any products
    if (existingUOM._count.products > 0) {
      throw new ConflictException(
        "Cannot delete UOM that is being used by products",
      );
    }

    await prisma.uOM.delete({
      where: { id },
    });

    this.logger.log(`UOM deleted successfully: ${id}`);
    return { message: "UOM deleted successfully" };
  }

  async toggleActive(tenantClient: PrismaClient, id: string, userId?: string) {
    const prisma = this.getPrisma(tenantClient);
    this.logger.log(`Toggling UOM active status: ${id}`);

    const existingUOM = await prisma.uOM.findUnique({
      where: { id },
    });

    if (!existingUOM) {
      throw new NotFoundException("UOM not found");
    }

    const uom = await prisma.uOM.update({
      where: { id },
      data: {
        isActive: !existingUOM.isActive,
        updatedById: userId || null,
      },
    });

    this.logger.log(`UOM active status toggled: ${id} -> ${uom.isActive}`);
    return uom;
  }

  async bulkDelete(tenantClient: PrismaClient, ids: string[]) {
    const prisma = this.getPrisma(tenantClient);
    this.logger.log(`Bulk deleting ${ids.length} UOMs`);

    // Check for UOMs with products
    const uomsWithProducts = await prisma.uOM.findMany({
      where: {
        id: { in: ids },
        products: {
          some: {},
        },
      },
      select: { id: true, name: true, symbol: true },
    });

    if (uomsWithProducts.length > 0) {
      const uomNames = uomsWithProducts.map((u) => `${u.name} (${u.symbol})`);
      throw new ConflictException(
        `Cannot delete UOMs that are being used by products: ${uomNames.join(", ")}`,
      );
    }

    const deletedUOMs = await prisma.uOM.deleteMany({
      where: { id: { in: ids } },
    });

    this.logger.log(`Bulk deleted ${deletedUOMs.count} UOMs`);
    return { count: deletedUOMs.count, message: "UOMs deleted successfully" };
  }
}
