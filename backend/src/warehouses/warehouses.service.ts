import { Injectable, BadRequestException, NotFoundException, ConflictException, Logger } from '@nestjs/common';
import { PrismaClient, Warehouse, WarehouseStatus, WarehouseType } from '@prisma/client';
import { CreateWarehouseDto } from './dto/create-warehouse.dto';
import { UpdateWarehouseDto } from './dto/update-warehouse.dto';
import { WarehouseFiltersDto } from './dto/warehouse-filters.dto';
import { UpdateCapacityDto } from './dto/update-capacity.dto';
import { AssignManagerDto } from './dto/assign-manager.dto';
import { createPaginatedResponse, getPaginationParams } from '../common/utils/pagination.helper';
import { PaginatedResponse } from '../common/dto/pagination.dto';

@Injectable()
export class WarehousesService {
  private readonly logger = new Logger(WarehousesService.name);

  private getPrisma(tenantClient?: PrismaClient): PrismaClient {
    if (!tenantClient) {
      throw new BadRequestException('Tenant context is required for warehouse operations');
    }
    return tenantClient;
  }

  /**
   * Create a new warehouse
   */
  async create(tenantClient: PrismaClient, dto: CreateWarehouseDto, userId: string): Promise<Warehouse> {
    const prisma = this.getPrisma(tenantClient);

    // Check if code already exists
    const existingByCode = await prisma.warehouse.findUnique({
      where: { code: dto.code },
    });

    if (existingByCode) {
      throw new ConflictException(`Warehouse with code ${dto.code} already exists`);
    }

    // Verify location exists
    const location = await prisma.location.findUnique({
      where: { id: dto.locationId },
    });

    if (!location) {
      throw new NotFoundException(`Location with ID ${dto.locationId} not found`);
    }

    // Verify manager exists if provided
    if (dto.managerId) {
      const manager = await prisma.user.findUnique({
        where: { id: dto.managerId },
      });

      if (!manager) {
        throw new NotFoundException(`User with ID ${dto.managerId} not found`);
      }
    }

    // Calculate available capacity (initially equals total capacity since usedCapacity is 0)
    const availableCapacity = dto.totalCapacity;

    const warehouse = await prisma.warehouse.create({
      data: {
        name: dto.name,
        code: dto.code,
        warehouseType: dto.warehouseType,
        locationId: dto.locationId,
        address: dto.address,
        contactPerson: dto.contactPerson,
        contactPhone: dto.contactPhone,
        contactEmail: dto.contactEmail,
        totalCapacity: dto.totalCapacity,
        usedCapacity: 0,
        availableCapacity,
        capacityUnit: dto.capacityUnit || 'CUBIC_METER',
        status: WarehouseStatus.ACTIVE,
        isActive: dto.isActive !== undefined ? dto.isActive : true,
        managerId: dto.managerId,
        description: dto.description,
        notes: dto.notes,
      },
      include: {
        location: true,
        manager: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
        _count: {
          select: {
            zones: true,
            stockBalances: true,
            capacityAlerts: true,
          },
        },
      },
    });

    this.logger.log(`Warehouse created: ${warehouse.id} - ${warehouse.name}`);
    return warehouse;
  }

  /**
   * Find all warehouses with pagination and filters
   */
  async findAll(
    tenantClient: PrismaClient,
    filters: WarehouseFiltersDto,
  ): Promise<PaginatedResponse<Warehouse>> {
    const prisma = this.getPrisma(tenantClient);
    const { page = 1, limit = 10 } = filters;
    const { skip, take } = getPaginationParams(page, limit);

    const where: any = {};

    if (filters.search) {
      where.OR = [
        { name: { contains: filters.search, mode: 'insensitive' } },
        { code: { contains: filters.search, mode: 'insensitive' } },
        { address: { contains: filters.search, mode: 'insensitive' } },
      ];
    }

    if (filters.warehouseType) {
      where.warehouseType = filters.warehouseType;
    }

    if (filters.status) {
      where.status = filters.status;
    }

    if (filters.locationId) {
      where.locationId = filters.locationId;
    }

    if (filters.managerId) {
      where.managerId = filters.managerId;
    }

    if (filters.isActive !== undefined) {
      where.isActive = filters.isActive;
    }

    const [warehouses, total] = await Promise.all([
      prisma.warehouse.findMany({
        where,
        skip,
        take,
        orderBy: { createdAt: 'desc' },
        include: {
          location: {
            select: {
              id: true,
              name: true,
            },
          },
          manager: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
          _count: {
            select: {
              zones: true,
              stockBalances: true,
              capacityAlerts: true,
            },
          },
        },
      }),
      prisma.warehouse.count({ where }),
    ]);

    return createPaginatedResponse(warehouses, total, page, limit);
  }

  /**
   * Find one warehouse by ID
   */
  async findOne(tenantClient: PrismaClient, id: string): Promise<Warehouse> {
    const prisma = this.getPrisma(tenantClient);

    const warehouse = await prisma.warehouse.findUnique({
      where: { id },
      include: {
        location: true,
        manager: {
          select: {
            id: true,
            name: true,
            email: true,
            phone: true,
          },
        },
        zones: {
          where: { isActive: true },
          orderBy: { name: 'asc' },
        },
        _count: {
          select: {
            zones: true,
            stockBalances: true,
            capacityAlerts: true,
          },
        },
      },
    });

    if (!warehouse) {
      throw new NotFoundException(`Warehouse with ID ${id} not found`);
    }

    return warehouse;
  }

  /**
   * Update warehouse
   */
  async update(tenantClient: PrismaClient, id: string, dto: UpdateWarehouseDto, userId: string): Promise<Warehouse> {
    const prisma = this.getPrisma(tenantClient);

    // Check if warehouse exists
    const existing = await prisma.warehouse.findUnique({
      where: { id },
    });

    if (!existing) {
      throw new NotFoundException(`Warehouse with ID ${id} not found`);
    }

    // Check if code is being changed and if new code already exists
    if (dto.code && dto.code !== existing.code) {
      const codeExists = await prisma.warehouse.findUnique({
        where: { code: dto.code },
      });

      if (codeExists) {
        throw new ConflictException(`Warehouse with code ${dto.code} already exists`);
      }
    }

    // Verify location exists if being updated
    if (dto.locationId && dto.locationId !== existing.locationId) {
      const location = await prisma.location.findUnique({
        where: { id: dto.locationId },
      });

      if (!location) {
        throw new NotFoundException(`Location with ID ${dto.locationId} not found`);
      }
    }

    // Verify manager exists if being updated
    if (dto.managerId !== undefined) {
      if (dto.managerId) {
        const manager = await prisma.user.findUnique({
          where: { id: dto.managerId },
        });

        if (!manager) {
          throw new NotFoundException(`User with ID ${dto.managerId} not found`);
        }
      }
    }

    // Calculate available capacity if totalCapacity is being updated
    const updateData: any = { ...dto };
    if (dto.totalCapacity !== undefined) {
      const usedCapacity = existing.usedCapacity;
      updateData.availableCapacity = dto.totalCapacity - usedCapacity;
    }

    const warehouse = await prisma.warehouse.update({
      where: { id },
      data: updateData,
      include: {
        location: true,
        manager: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
        _count: {
          select: {
            zones: true,
            stockBalances: true,
            capacityAlerts: true,
          },
        },
      },
    });

    this.logger.log(`Warehouse updated: ${warehouse.id} - ${warehouse.name}`);
    return warehouse;
  }

  /**
   * Delete warehouse (soft delete by setting isActive to false)
   */
  async remove(tenantClient: PrismaClient, id: string): Promise<void> {
    const prisma = this.getPrisma(tenantClient);

    const warehouse = await prisma.warehouse.findUnique({
      where: { id },
      include: {
        _count: {
          select: {
            stockBalances: true,
            zones: true,
          },
        },
      },
    });

    if (!warehouse) {
      throw new NotFoundException(`Warehouse with ID ${id} not found`);
    }

    // Check if warehouse has stock or zones
    if (warehouse._count.stockBalances > 0) {
      throw new BadRequestException('Cannot delete warehouse with existing stock balances');
    }

    if (warehouse._count.zones > 0) {
      throw new BadRequestException('Cannot delete warehouse with existing zones. Please delete zones first.');
    }

    // Soft delete by setting isActive to false
    await prisma.warehouse.update({
      where: { id },
      data: { isActive: false, status: WarehouseStatus.INACTIVE },
    });

    this.logger.log(`Warehouse deleted (soft): ${id}`);
  }

  /**
   * Update warehouse capacity
   */
  async updateCapacity(tenantClient: PrismaClient, id: string, dto: UpdateCapacityDto): Promise<Warehouse> {
    const prisma = this.getPrisma(tenantClient);

    const warehouse = await prisma.warehouse.findUnique({
      where: { id },
    });

    if (!warehouse) {
      throw new NotFoundException(`Warehouse with ID ${id} not found`);
    }

    const updateData: any = {};

    if (dto.totalCapacity !== undefined) {
      updateData.totalCapacity = dto.totalCapacity;
      const usedCapacity = dto.usedCapacity !== undefined ? dto.usedCapacity : warehouse.usedCapacity;
      updateData.availableCapacity = dto.totalCapacity - usedCapacity;
    }

    if (dto.usedCapacity !== undefined) {
      updateData.usedCapacity = dto.usedCapacity;
      const totalCapacity = dto.totalCapacity !== undefined ? dto.totalCapacity : warehouse.totalCapacity;
      updateData.availableCapacity = totalCapacity - dto.usedCapacity;
    }

    if (dto.capacityUnit) {
      updateData.capacityUnit = dto.capacityUnit;
    }

    return prisma.warehouse.update({
      where: { id },
      data: updateData,
      include: {
        location: true,
        manager: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    });
  }

  /**
   * Get capacity information for a warehouse
   */
  async getCapacityInfo(tenantClient: PrismaClient, id: string) {
    const prisma = this.getPrisma(tenantClient);

    const warehouse = await prisma.warehouse.findUnique({
      where: { id },
      select: {
        id: true,
        name: true,
        code: true,
        totalCapacity: true,
        usedCapacity: true,
        availableCapacity: true,
        capacityUnit: true,
      },
    });

    if (!warehouse) {
      throw new NotFoundException(`Warehouse with ID ${id} not found`);
    }

    const capacityPercentage = warehouse.totalCapacity > 0
      ? (warehouse.usedCapacity / warehouse.totalCapacity) * 100
      : 0;

    return {
      ...warehouse,
      capacityPercentage: Math.round(capacityPercentage * 100) / 100,
    };
  }

  /**
   * Check capacity alerts for a warehouse
   */
  async checkCapacityAlerts(tenantClient: PrismaClient, id: string) {
    const prisma = this.getPrisma(tenantClient);

    const warehouse = await prisma.warehouse.findUnique({
      where: { id },
    });

    if (!warehouse) {
      throw new NotFoundException(`Warehouse with ID ${id} not found`);
    }

    const alerts = await prisma.warehouseCapacityAlert.findMany({
      where: {
        warehouseId: id,
        isResolved: false,
      },
      orderBy: { createdAt: 'desc' },
      include: {
        zone: {
          select: {
            id: true,
            name: true,
            code: true,
          },
        },
        resolver: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    });

    return alerts;
  }

  /**
   * Calculate available capacity
   */
  async calculateAvailableCapacity(tenantClient: PrismaClient, id: string): Promise<number> {
    const prisma = this.getPrisma(tenantClient);

    const warehouse = await prisma.warehouse.findUnique({
      where: { id },
      select: {
        totalCapacity: true,
        usedCapacity: true,
      },
    });

    if (!warehouse) {
      throw new NotFoundException(`Warehouse with ID ${id} not found`);
    }

    return warehouse.totalCapacity - warehouse.usedCapacity;
  }

  /**
   * Assign manager to warehouse
   */
  async assignManager(tenantClient: PrismaClient, id: string, managerId: string): Promise<Warehouse> {
    const prisma = this.getPrisma(tenantClient);

    const warehouse = await prisma.warehouse.findUnique({
      where: { id },
    });

    if (!warehouse) {
      throw new NotFoundException(`Warehouse with ID ${id} not found`);
    }

    const manager = await prisma.user.findUnique({
      where: { id: managerId },
    });

    if (!manager) {
      throw new NotFoundException(`User with ID ${managerId} not found`);
    }

    return prisma.warehouse.update({
      where: { id },
      data: { managerId },
      include: {
        manager: {
          select: {
            id: true,
            name: true,
            email: true,
            phone: true,
          },
        },
        location: true,
      },
    });
  }

  /**
   * Remove manager from warehouse
   */
  async removeManager(tenantClient: PrismaClient, id: string): Promise<Warehouse> {
    const prisma = this.getPrisma(tenantClient);

    const warehouse = await prisma.warehouse.findUnique({
      where: { id },
    });

    if (!warehouse) {
      throw new NotFoundException(`Warehouse with ID ${id} not found`);
    }

    return prisma.warehouse.update({
      where: { id },
      data: { managerId: null },
      include: {
        location: true,
      },
    });
  }

  /**
   * Update warehouse status
   */
  async updateStatus(tenantClient: PrismaClient, id: string, status: WarehouseStatus): Promise<Warehouse> {
    const prisma = this.getPrisma(tenantClient);

    const warehouse = await prisma.warehouse.findUnique({
      where: { id },
    });

    if (!warehouse) {
      throw new NotFoundException(`Warehouse with ID ${id} not found`);
    }

    return prisma.warehouse.update({
      where: { id },
      data: { status },
      include: {
        location: true,
        manager: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    });
  }

  /**
   * Get warehouse statistics
   */
  async getWarehouseStats(tenantClient: PrismaClient, id: string) {
    const prisma = this.getPrisma(tenantClient);

    const warehouse = await prisma.warehouse.findUnique({
      where: { id },
      include: {
        _count: {
          select: {
            zones: true,
            stockBalances: true,
            capacityAlerts: true,
          },
        },
      },
    });

    if (!warehouse) {
      throw new NotFoundException(`Warehouse with ID ${id} not found`);
    }

    // Get active alerts count
    const activeAlertsCount = await prisma.warehouseCapacityAlert.count({
      where: {
        warehouseId: id,
        isResolved: false,
      },
    });

    // Calculate capacity percentage
    const capacityPercentage = warehouse.totalCapacity > 0
      ? (warehouse.usedCapacity / warehouse.totalCapacity) * 100
      : 0;

    return {
      warehouse: {
        id: warehouse.id,
        name: warehouse.name,
        code: warehouse.code,
        status: warehouse.status,
        isActive: warehouse.isActive,
      },
      capacity: {
        total: warehouse.totalCapacity,
        used: warehouse.usedCapacity,
        available: warehouse.availableCapacity,
        percentage: Math.round(capacityPercentage * 100) / 100,
        unit: warehouse.capacityUnit,
      },
      counts: {
        zones: warehouse._count.zones,
        stockBalances: warehouse._count.stockBalances,
        totalAlerts: warehouse._count.capacityAlerts,
        activeAlerts: activeAlertsCount,
      },
    };
  }

  /**
   * Get stock summary for warehouse
   */
  async getStockSummary(tenantClient: PrismaClient, id: string) {
    const prisma = this.getPrisma(tenantClient);

    const warehouse = await prisma.warehouse.findUnique({
      where: { id },
    });

    if (!warehouse) {
      throw new NotFoundException(`Warehouse with ID ${id} not found`);
    }

    const stockBalances = await prisma.warehouseStockBalance.findMany({
      where: { warehouseId: id },
      include: {
        product: {
          select: {
            id: true,
            name: true,
            sku: true,
          },
        },
        zone: {
          select: {
            id: true,
            name: true,
            code: true,
          },
        },
      },
      orderBy: { lastUpdated: 'desc' },
    });

    const totalProducts = stockBalances.length;
    const totalQuantity = stockBalances.reduce((sum, balance) => sum + balance.quantity, 0);
    const totalReserved = stockBalances.reduce((sum, balance) => sum + balance.reservedQuantity, 0);
    const totalAvailable = stockBalances.reduce((sum, balance) => sum + balance.availableQuantity, 0);

    return {
      warehouse: {
        id: warehouse.id,
        name: warehouse.name,
        code: warehouse.code,
      },
      summary: {
        totalProducts,
        totalQuantity,
        totalReserved,
        totalAvailable,
      },
      stockBalances,
    };
  }
}

