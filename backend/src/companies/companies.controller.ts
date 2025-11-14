import { Controller, Get, Post, Patch, Delete, Body, Param, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiResponse, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CompaniesService } from './companies.service';
import { TenantClient } from '../common/decorators/tenant-client.decorator';
import { PrismaClient } from '@prisma/client';

@ApiTags('Companies')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('companies')
export class CompaniesController {
  constructor(private readonly companiesService: CompaniesService) {}

  @Get()
  @ApiOperation({ summary: 'List companies' })
  findAll(
    @TenantClient() tenantClient: PrismaClient,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('search') search?: string,
    @Query('isActive') isActive?: string,
  ) {
    // Convert query params: only convert to number if provided and not empty
    // Empty strings and undefined should both be treated as undefined
    const pageNum = page && page.trim() !== '' ? Number(page) : undefined;
    const limitNum = limit && limit.trim() !== '' ? Number(limit) : undefined;
    
    return this.companiesService.findAll(tenantClient, { 
      page: pageNum,
      limit: limitNum,
      search, 
      isActive: isActive === undefined || isActive === '' ? undefined : isActive === 'true' 
    });
  }

  @Post()
  @ApiOperation({ summary: 'Create company' })
  create(
    @TenantClient() tenantClient: PrismaClient,
    @Body() body: { name: string; code?: string },
  ) {
    return this.companiesService.create(tenantClient, body.name, body.code);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get company' })
  findOne(
    @TenantClient() tenantClient: PrismaClient,
    @Param('id') id: string,
  ) {
    return this.companiesService.findOne(tenantClient, id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update company' })
  update(
    @TenantClient() tenantClient: PrismaClient,
    @Param('id') id: string,
    @Body() body: { name?: string; code?: string; isActive?: boolean },
  ) {
    return this.companiesService.update(tenantClient, id, body);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete company' })
  @ApiResponse({ status: 200, description: 'Company deleted successfully' })
  @ApiResponse({ status: 404, description: 'Company not found' })
  @ApiResponse({ status: 409, description: 'Cannot delete company with associated products' })
  remove(
    @TenantClient() tenantClient: PrismaClient,
    @Param('id') id: string,
  ) {
    return this.companiesService.softDelete(tenantClient, id);
  }

  @Get(':id/products')
  @ApiOperation({ summary: 'List products belonging to a company' })
  getProducts(
    @TenantClient() tenantClient: PrismaClient,
    @Param('id') id: string,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
    @Query('search') search?: string,
  ) {
    return this.companiesService.getProducts(tenantClient, id, { page: Number(page) || 1, limit: Number(limit) || 10, search });
  }
}


