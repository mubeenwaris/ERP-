import { 
  Controller, 
  Get, 
  Post, 
  Body, 
  Patch, 
  Param, 
  Delete, 
  UseGuards, 
  Query
} from '@nestjs/common';
import { 
  ApiTags, 
  ApiOperation, 
  ApiResponse, 
  ApiBearerAuth, 
  ApiQuery,
  ApiParam 
} from '@nestjs/swagger';
import { CategoriesService } from './categories.service';
import { CreateCategoryDto } from './dto/create-category.dto';
import { UpdateCategoryDto } from './dto/update-category.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { PaginationDto } from '../common/dto/pagination.dto';
import { TenantClient } from '../common/decorators/tenant-client.decorator';
import { PrismaClient } from '@prisma/client';

@ApiTags('Categories')
@Controller('categories')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class CategoriesController {
  constructor(private readonly categoriesService: CategoriesService) {}

  @Post()
  @ApiOperation({ summary: 'Create a new category' })
  @ApiResponse({ status: 201, description: 'Category created successfully' })
  @ApiResponse({ status: 400, description: 'Bad request' })
  @ApiResponse({ status: 409, description: 'Category already exists' })
  create(
    @TenantClient() tenantClient: PrismaClient,
    @Body() createCategoryDto: CreateCategoryDto,
  ) {
    return this.categoriesService.create(tenantClient, createCategoryDto);
  }

  @Get()
  @ApiOperation({ summary: 'Get all categories' })
  @ApiQuery({ name: 'active', required: false, description: 'Filter by active status' })
  @ApiResponse({ status: 200, description: 'Categories retrieved successfully' })
  findAll(
    @TenantClient() tenantClient: PrismaClient,
    @Query() paginationDto: PaginationDto,
    @Query('active') active?: string
  ) {
    if (active === 'true') {
      return this.categoriesService.findActive(tenantClient);
    }
    return this.categoriesService.findAll(tenantClient, paginationDto);
  }

  @Get('stats')
  @ApiOperation({ summary: 'Get category statistics' })
  @ApiResponse({ status: 200, description: 'Category statistics retrieved successfully' })
  getStats(@TenantClient() tenantClient: PrismaClient) {
    return this.categoriesService.getCategoryStats(tenantClient);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get category by ID' })
  @ApiParam({ name: 'id', description: 'Category ID' })
  @ApiResponse({ status: 200, description: 'Category retrieved successfully' })
  @ApiResponse({ status: 404, description: 'Category not found' })
  findOne(
    @TenantClient() tenantClient: PrismaClient,
    @Param('id') id: string,
  ) {
    return this.categoriesService.findOne(tenantClient, id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update category' })
  @ApiParam({ name: 'id', description: 'Category ID' })
  @ApiResponse({ status: 200, description: 'Category updated successfully' })
  @ApiResponse({ status: 404, description: 'Category not found' })
  @ApiResponse({ status: 409, description: 'Category name already exists' })
  update(
    @TenantClient() tenantClient: PrismaClient,
    @Param('id') id: string,
    @Body() updateCategoryDto: UpdateCategoryDto,
  ) {
    return this.categoriesService.update(tenantClient, id, updateCategoryDto);
  }

  @Patch(':id/toggle-active')
  @ApiOperation({ summary: 'Toggle category active status' })
  @ApiParam({ name: 'id', description: 'Category ID' })
  @ApiResponse({ status: 200, description: 'Category status toggled successfully' })
  @ApiResponse({ status: 404, description: 'Category not found' })
  toggleActive(
    @TenantClient() tenantClient: PrismaClient,
    @Param('id') id: string,
  ) {
    return this.categoriesService.toggleActive(tenantClient, id);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete category' })
  @ApiParam({ name: 'id', description: 'Category ID' })
  @ApiResponse({ status: 200, description: 'Category deleted successfully' })
  @ApiResponse({ status: 404, description: 'Category not found' })
  @ApiResponse({ status: 400, description: 'Cannot delete category with products' })
  remove(
    @TenantClient() tenantClient: PrismaClient,
    @Param('id') id: string,
  ) {
    return this.categoriesService.remove(tenantClient, id);
  }

  @Delete('bulk')
  @ApiOperation({ summary: 'Bulk delete categories' })
  @ApiResponse({ status: 200, description: 'Categories deleted successfully' })
  @ApiResponse({ status: 400, description: 'Bad request' })
  @ApiResponse({ status: 409, description: 'Some categories cannot be deleted' })
  bulkDelete(
    @TenantClient() tenantClient: PrismaClient,
    @Body() bulkDeleteDto: { ids: string[] },
  ) {
    return this.categoriesService.bulkDelete(tenantClient, bulkDeleteDto.ids);
  }
}
