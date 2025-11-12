import { Controller, Get, Post, Body, Patch, Param, Delete, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { SuppliersService } from './suppliers.service';
import { CreateSupplierDto } from './dto/create-supplier.dto';
import { UpdateSupplierDto } from './dto/update-supplier.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { PaginationDto } from '../common/dto/pagination.dto';
import { SuppliersQueryDto } from './dto/suppliers-query.dto';
import { TenantClient } from '../common/decorators/tenant-client.decorator';
import { PrismaClient } from '@prisma/client';

@ApiTags('Suppliers')
@Controller('suppliers')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class SuppliersController {
  constructor(private readonly suppliersService: SuppliersService) {}

  @Post()
  @ApiOperation({ summary: 'Create a new supplier' })
  @ApiResponse({ status: 201, description: 'Supplier created successfully' })
  @ApiResponse({ status: 400, description: 'Bad request' })
  @ApiResponse({ status: 409, description: 'Supplier with this name already exists' })
  create(@TenantClient() tenantClient: PrismaClient, @Body() createSupplierDto: CreateSupplierDto) {
    return this.suppliersService.create(tenantClient, createSupplierDto);
  }

  @Get()
  @ApiOperation({ summary: 'Get all suppliers' })
  @ApiResponse({ status: 200, description: 'Suppliers retrieved successfully' })
  findAll(@TenantClient() tenantClient: PrismaClient, @Query() queryDto: SuppliersQueryDto) {
    const { page, limit, search } = queryDto;
    const paginationDto = { page, limit };
    return this.suppliersService.findAll(tenantClient, paginationDto, search);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get supplier by ID' })
  @ApiResponse({ status: 200, description: 'Supplier retrieved successfully' })
  @ApiResponse({ status: 404, description: 'Supplier not found' })
  findOne(@TenantClient() tenantClient: PrismaClient, @Param('id') id: string) {
    return this.suppliersService.findOne(tenantClient, id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update supplier' })
  @ApiResponse({ status: 200, description: 'Supplier updated successfully' })
  @ApiResponse({ status: 404, description: 'Supplier not found' })
  @ApiResponse({ status: 409, description: 'Supplier with this name already exists' })
  update(
    @TenantClient() tenantClient: PrismaClient,
    @Param('id') id: string,
    @Body() updateSupplierDto: UpdateSupplierDto,
  ) {
    return this.suppliersService.update(tenantClient, id, updateSupplierDto);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete supplier' })
  @ApiResponse({ status: 200, description: 'Supplier deleted successfully' })
  @ApiResponse({ status: 404, description: 'Supplier not found' })
  @ApiResponse({ status: 409, description: 'Cannot delete supplier with associated products' })
  remove(@TenantClient() tenantClient: PrismaClient, @Param('id') id: string) {
    return this.suppliersService.remove(tenantClient, id);
  }

  @Patch(':id/toggle-active')
  @ApiOperation({ summary: 'Toggle supplier active status' })
  @ApiResponse({ status: 200, description: 'Supplier status toggled successfully' })
  @ApiResponse({ status: 404, description: 'Supplier not found' })
  toggleActive(@TenantClient() tenantClient: PrismaClient, @Param('id') id: string) {
    return this.suppliersService.toggleActive(tenantClient, id);
  }

  @Delete('bulk')
  @ApiOperation({ summary: 'Bulk delete suppliers' })
  @ApiResponse({ status: 200, description: 'Suppliers deleted successfully' })
  @ApiResponse({ status: 400, description: 'Bad request' })
  @ApiResponse({ status: 409, description: 'Some suppliers cannot be deleted' })
  bulkDelete(@TenantClient() tenantClient: PrismaClient, @Body() bulkDeleteDto: { ids: string[] }) {
    return this.suppliersService.bulkDelete(tenantClient, bulkDeleteDto.ids);
  }
}
