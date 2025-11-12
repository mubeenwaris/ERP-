import { BadRequestException, Injectable, NotFoundException, ConflictException, Logger } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';
import { CreateSupplierDto } from './dto/create-supplier.dto';
import { UpdateSupplierDto } from './dto/update-supplier.dto';
import { PaginationDto } from '../common/dto/pagination.dto';
import { createPaginatedResponse, getPaginationParams } from '../common/utils/pagination.helper';

@Injectable()
export class SuppliersService {
  private readonly logger = new Logger(SuppliersService.name);

  private getPrisma(tenantClient?: PrismaClient): PrismaClient {
    if (!tenantClient) {
      throw new BadRequestException('Tenant context is required for supplier operations');
    }

    return tenantClient;
  }

  async create(tenantClient: PrismaClient, createSupplierDto: CreateSupplierDto) {
    const prisma = this.getPrisma(tenantClient);
    this.logger.log(`Creating supplier: ${createSupplierDto.name}`);
    
    // Check if supplier with same name already exists
    const existingSupplier = await prisma.supplier.findFirst({
      where: { name: createSupplierDto.name },
    });

    if (existingSupplier) {
      this.logger.warn(`Supplier with name ${createSupplierDto.name} already exists`);
      throw new ConflictException('Supplier with this name already exists');
    }

    const supplier = await prisma.supplier.create({
      data: createSupplierDto,
    });

    this.logger.log(`Supplier created successfully: ${supplier.id}`);
    return supplier;
  }

  async findAll(
    tenantClient: PrismaClient,
    paginationDto: PaginationDto,
    search?: string
  ) {
    const prisma = this.getPrisma(tenantClient);
    const { page = 1, limit = 10 } = paginationDto;
    const { skip, take } = getPaginationParams(page, limit);
    
    this.logger.log(`Fetching suppliers - search: ${search || 'none'}`);
    
    const where: any = {};
    
    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { contactPerson: { contains: search, mode: 'insensitive' } },
        { email: { contains: search, mode: 'insensitive' } },
      ];
    }

    const [suppliers, total] = await Promise.all([
      prisma.supplier.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take,
      }),
      prisma.supplier.count({ where }),
    ]);

    this.logger.log(`Found ${total} total suppliers, returning ${suppliers.length} for page ${page}`);
    return createPaginatedResponse(suppliers, total, page, limit);
  }

  async findOne(tenantClient: PrismaClient, id: string) {
    const prisma = this.getPrisma(tenantClient);
    this.logger.log(`Fetching supplier: ${id}`);
    
    const supplier = await prisma.supplier.findUnique({
      where: { id },
    });

    if (!supplier) {
      this.logger.warn(`Supplier not found: ${id}`);
      throw new NotFoundException('Supplier not found');
    }

    this.logger.log(`Supplier found: ${supplier.name}`);
    return supplier;
  }

  async update(tenantClient: PrismaClient, id: string, updateSupplierDto: UpdateSupplierDto) {
    const prisma = this.getPrisma(tenantClient);
    this.logger.log(`Updating supplier: ${id}`);
    
    // Check if supplier exists
    await this.findOne(prisma, id);

    // Check if name is being changed and if new name already exists
    if (updateSupplierDto.name) {
      const existingSupplier = await prisma.supplier.findFirst({
        where: { 
          name: updateSupplierDto.name,
          id: { not: id }
        },
      });

      if (existingSupplier) {
        this.logger.warn(`Supplier with name ${updateSupplierDto.name} already exists`);
        throw new ConflictException('Supplier with this name already exists');
      }
    }

    const updatedSupplier = await prisma.supplier.update({
      where: { id },
      data: updateSupplierDto,
    });

    this.logger.log(`Supplier updated successfully: ${updatedSupplier.id}`);
    return updatedSupplier;
  }

  async remove(tenantClient: PrismaClient, id: string) {
    const prisma = this.getPrisma(tenantClient);
    this.logger.log(`Deleting supplier: ${id}`);
    
    // Check if supplier exists
    await this.findOne(prisma, id);

    // Check if supplier has products
    const products = await prisma.product.findMany({
      where: { supplierId: id },
    });

    if (products.length > 0) {
      this.logger.warn(`Cannot delete supplier ${id}: has associated products`);
      throw new ConflictException('Cannot delete supplier with associated products');
    }

    await prisma.supplier.delete({
      where: { id },
    });

    this.logger.log(`Supplier deleted successfully: ${id}`);
    return { message: 'Supplier deleted successfully' };
  }

  async toggleActive(tenantClient: PrismaClient, id: string) {
    const prisma = this.getPrisma(tenantClient);
    this.logger.log(`Toggling active status for supplier: ${id}`);
    
    const supplier = await this.findOne(prisma, id);
    
    const updatedSupplier = await prisma.supplier.update({
      where: { id },
      data: { isActive: !supplier.isActive },
    });

    this.logger.log(`Supplier ${id} is now ${updatedSupplier.isActive ? 'active' : 'inactive'}`);
    return updatedSupplier;
  }

  async bulkDelete(tenantClient: PrismaClient, ids: string[]) {
    const prisma = this.getPrisma(tenantClient);
    this.logger.log(`Bulk deleting ${ids.length} suppliers`);
    
    // Check for suppliers with products
    const suppliersWithProducts = await prisma.supplier.findMany({
      where: { 
        id: { in: ids },
        products: {
          some: {}
        }
      },
      select: { id: true, name: true }
    });

    if (suppliersWithProducts.length > 0) {
      const supplierNames = suppliersWithProducts.map(s => s.name);
      throw new ConflictException(`Cannot delete suppliers with products: ${supplierNames.join(', ')}`);
    }

    const deletedSuppliers = await prisma.supplier.deleteMany({
      where: { id: { in: ids } },
    });

    this.logger.log(`Bulk deleted ${deletedSuppliers.count} suppliers`);
    return { count: deletedSuppliers.count, message: 'Suppliers deleted successfully' };
  }
}
