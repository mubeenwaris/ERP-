import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UseGuards,
  Query,
} from "@nestjs/common";
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiQuery,
  ApiParam,
} from "@nestjs/swagger";
import { CategoriesService } from "./categories.service";
import { CreateCategoryDto } from "./dto/create-category.dto";
import { UpdateCategoryDto } from "./dto/update-category.dto";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard";
import { PermissionsGuard } from "../users/guards/permissions.guard";
import { RequirePermission } from "../users/decorators/permissions.decorator";
import { PaginationDto } from "../common/dto/pagination.dto";
import { TenantClient } from "../common/decorators/tenant-client.decorator";
import { PrismaClient } from "@prisma/client";
import { Req } from "@nestjs/common";

@ApiTags("Categories")
@Controller("categories")
@UseGuards(JwtAuthGuard, PermissionsGuard)
@ApiBearerAuth()
export class CategoriesController {
  constructor(private readonly categoriesService: CategoriesService) {}

  @Post()
  @RequirePermission("categories.create")
  @ApiOperation({ summary: "Create a new category" })
  @ApiResponse({ status: 201, description: "Category created successfully" })
  @ApiResponse({ status: 400, description: "Bad request" })
  @ApiResponse({ status: 409, description: "Category already exists" })
  create(
    @TenantClient() tenantClient: PrismaClient,
    @Body() createCategoryDto: CreateCategoryDto,
    @Req() req: any,
  ) {
    const userId = req.user?.id;
    return this.categoriesService.create(
      tenantClient,
      createCategoryDto,
      userId,
    );
  }

  @Get()
  @RequirePermission("categories.read")
  @ApiOperation({ summary: "Get all categories" })
  @ApiQuery({
    name: "active",
    required: false,
    description: "Filter by active status",
  })
  @ApiResponse({
    status: 200,
    description: "Categories retrieved successfully",
  })
  findAll(
    @TenantClient() tenantClient: PrismaClient,
    @Query() paginationDto: PaginationDto,
    @Query("active") active?: string,
  ) {
    if (active === "true") {
      return this.categoriesService.findActive(tenantClient);
    }
    return this.categoriesService.findAll(tenantClient, paginationDto);
  }

  @Get("stats")
  @RequirePermission("categories.read")
  @ApiOperation({ summary: "Get category statistics" })
  @ApiResponse({
    status: 200,
    description: "Category statistics retrieved successfully",
  })
  getStats(@TenantClient() tenantClient: PrismaClient) {
    return this.categoriesService.getCategoryStats(tenantClient);
  }

  @Get(":id")
  @RequirePermission("categories.read")
  @ApiOperation({ summary: "Get category by ID" })
  @ApiParam({ name: "id", description: "Category ID" })
  @ApiResponse({ status: 200, description: "Category retrieved successfully" })
  @ApiResponse({ status: 404, description: "Category not found" })
  findOne(@TenantClient() tenantClient: PrismaClient, @Param("id") id: string) {
    return this.categoriesService.findOne(tenantClient, id);
  }

  @Patch(":id")
  @RequirePermission("categories.update")
  @ApiOperation({ summary: "Update category" })
  @ApiParam({ name: "id", description: "Category ID" })
  @ApiResponse({ status: 200, description: "Category updated successfully" })
  @ApiResponse({ status: 404, description: "Category not found" })
  @ApiResponse({ status: 409, description: "Category name already exists" })
  update(
    @TenantClient() tenantClient: PrismaClient,
    @Param("id") id: string,
    @Body() updateCategoryDto: UpdateCategoryDto,
    @Req() req: any,
  ) {
    const userId = req.user?.id;
    return this.categoriesService.update(
      tenantClient,
      id,
      updateCategoryDto,
      userId,
    );
  }

  @Patch(":id/toggle-active")
  @RequirePermission("categories.update")
  @ApiOperation({ summary: "Toggle category active status" })
  @ApiParam({ name: "id", description: "Category ID" })
  @ApiResponse({
    status: 200,
    description: "Category status toggled successfully",
  })
  @ApiResponse({ status: 404, description: "Category not found" })
  toggleActive(
    @TenantClient() tenantClient: PrismaClient,
    @Param("id") id: string,
    @Req() req: any,
  ) {
    const userId = req.user?.id;
    return this.categoriesService.toggleActive(tenantClient, id, userId);
  }

  @Delete(":id")
  @RequirePermission("categories.delete")
  @ApiOperation({ summary: "Delete category" })
  @ApiParam({ name: "id", description: "Category ID" })
  @ApiResponse({ status: 200, description: "Category deleted successfully" })
  @ApiResponse({ status: 404, description: "Category not found" })
  @ApiResponse({
    status: 400,
    description: "Cannot delete category with products",
  })
  remove(@TenantClient() tenantClient: PrismaClient, @Param("id") id: string) {
    return this.categoriesService.remove(tenantClient, id);
  }

  @Delete("bulk")
  @RequirePermission("categories.delete")
  @ApiOperation({ summary: "Bulk delete categories" })
  @ApiResponse({ status: 200, description: "Categories deleted successfully" })
  @ApiResponse({ status: 400, description: "Bad request" })
  @ApiResponse({
    status: 409,
    description: "Some categories cannot be deleted",
  })
  bulkDelete(
    @TenantClient() tenantClient: PrismaClient,
    @Body() bulkDeleteDto: { ids: string[] },
  ) {
    return this.categoriesService.bulkDelete(tenantClient, bulkDeleteDto.ids);
  }
}
