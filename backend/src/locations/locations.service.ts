import {
  BadRequestException,
  Injectable,
  NotFoundException,
  ConflictException,
  Logger,
} from "@nestjs/common";
import { PrismaClient } from "@prisma/client";
import { CreateLocationDto } from "./dto/create-location.dto";
import { UpdateLocationDto } from "./dto/update-location.dto";
import { PaginationDto } from "../common/dto/pagination.dto";
import {
  createPaginatedResponse,
  getPaginationParams,
} from "../common/utils/pagination.helper";

@Injectable()
export class LocationsService {
  private readonly logger = new Logger(LocationsService.name);

  private getPrisma(tenantClient?: PrismaClient): PrismaClient {
    if (!tenantClient) {
      throw new BadRequestException(
        "Tenant context is required for location operations",
      );
    }

    return tenantClient;
  }

  async create(
    tenantClient: PrismaClient,
    createLocationDto: CreateLocationDto,
    userId?: string,
  ) {
    const prisma = this.getPrisma(tenantClient);
    // Check if location name already exists
    const existingLocation = await prisma.location.findFirst({
      where: { name: createLocationDto.name },
    });

    if (existingLocation) {
      throw new ConflictException("Location with this name already exists");
    }

    return prisma.location.create({
      data: {
        ...createLocationDto,
        createdById: userId || null,
        updatedById: userId || null,
      },
    });
  }

  async findAll(
    tenantClient: PrismaClient,
    paginationDto: PaginationDto,
    search?: string,
  ) {
    const prisma = this.getPrisma(tenantClient);
    const { page = 1, limit = 10 } = paginationDto;
    const { skip, take } = getPaginationParams(page, limit);

    const where: any = {};

    if (search) {
      where.OR = [
        { name: { contains: search, mode: "insensitive" } },
        { address: { contains: search, mode: "insensitive" } },
      ];
    }

    const [locations, total] = await Promise.all([
      prisma.location.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip,
        take,
      }),
      prisma.location.count({ where }),
    ]);

    return createPaginatedResponse(locations, total, page, limit);
  }

  // Optimized method for POS - faster loading
  async findAllForPOS(tenantClient: PrismaClient) {
    const prisma = this.getPrisma(tenantClient);
    this.logger.log("🚀 Fast locations query for POS");

    const locations = await prisma.location.findMany({
      select: {
        id: true,
        name: true,
        address: true,
        createdAt: true,
        updatedAt: true,
      },
      orderBy: { name: "asc" }, // Alphabetical order for POS
    });

    this.logger.log(
      `⚡ POS locations query returned ${locations.length} locations`,
    );
    return locations;
  }

  async findOne(tenantClient: PrismaClient, id: string) {
    const prisma = this.getPrisma(tenantClient);

    const location = await prisma.location.findUnique({
      where: { id },
    });

    if (!location) {
      throw new NotFoundException("Location not found");
    }

    return location;
  }

  async update(
    tenantClient: PrismaClient,
    id: string,
    updateLocationDto: UpdateLocationDto,
    userId?: string,
  ) {
    const prisma = this.getPrisma(tenantClient);
    // Check if location exists
    await this.findOne(tenantClient, id);

    // Check if name is being changed and if new name already exists
    if (updateLocationDto.name) {
      const existingLocation = await prisma.location.findFirst({
        where: {
          name: updateLocationDto.name,
          id: { not: id },
        },
      });

      if (existingLocation) {
        throw new ConflictException("Location with this name already exists");
      }
    }

    return prisma.location.update({
      where: { id },
      data: {
        ...updateLocationDto,
        updatedById: userId || null,
      },
    });
  }

  async remove(tenantClient: PrismaClient, id: string) {
    const prisma = this.getPrisma(tenantClient);
    // Check if location exists
    await this.findOne(tenantClient, id);

    // Check if location has stock balances
    const stockBalances = await prisma.stockBalance.findMany({
      where: { locationId: id },
    });

    if (stockBalances.length > 0) {
      throw new ConflictException(
        "Cannot delete location with existing stock balances",
      );
    }

    await prisma.location.delete({
      where: { id },
    });

    return { message: "Location deleted successfully" };
  }

  async bulkDelete(tenantClient: PrismaClient, ids: string[]) {
    const prisma = this.getPrisma(tenantClient);
    this.logger.log(`Bulk deleting ${ids.length} locations`);

    // Check for locations with stock balances
    const locationsWithStock = await prisma.location.findMany({
      where: {
        id: { in: ids },
        stockBalances: {
          some: {},
        },
      },
      select: { id: true, name: true },
    });

    if (locationsWithStock.length > 0) {
      const locationNames = locationsWithStock.map((l) => l.name);
      throw new ConflictException(
        `Cannot delete locations with existing stock: ${locationNames.join(", ")}`,
      );
    }

    const deletedLocations = await prisma.location.deleteMany({
      where: { id: { in: ids } },
    });

    this.logger.log(`Bulk deleted ${deletedLocations.count} locations`);
    return {
      count: deletedLocations.count,
      message: "Locations deleted successfully",
    };
  }
}
