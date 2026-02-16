import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  Query,
  UseGuards,
  UseInterceptors,
  UploadedFile,
  Res,
  Req,
} from "@nestjs/common";
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiQuery,
  ApiConsumes,
  ApiParam,
} from "@nestjs/swagger";
import { ErrorResponseDto } from "../common/dto/error-response.dto";
import { FileInterceptor } from "@nestjs/platform-express";
import { Throttle } from "@nestjs/throttler";
import { multerConfig } from "../config/multer.config";
import { Response } from "express";
import { ProductsService } from "./products.service";
import { CreateProductDto } from "./dto/create-product.dto";
import { UpdateProductDto } from "./dto/update-product.dto";
import { BulkCreateProductDto } from "./dto/bulk-create-product.dto";
import { BulkUpdateProductDto } from "./dto/bulk-update-product.dto";
import { BulkDeleteProductDto } from "./dto/bulk-delete-product.dto";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard";
import { PaginationDto } from "../common/dto/pagination.dto";
import { ProductsQueryDto } from "./dto/products-query.dto";
import {
  validateFile,
  ALLOWED_MIME_TYPES,
  MAX_FILE_SIZE,
} from "../common/utils/file-validation.util";
import { TenantClient } from "../common/decorators/tenant-client.decorator";
import { PrismaClient } from "@prisma/client";
import { PermissionsGuard } from "../users/guards/permissions.guard";
import { RequirePermission } from "../users/decorators/permissions.decorator";

@ApiTags("Products")
@Controller("products")
@UseGuards(JwtAuthGuard, PermissionsGuard)
@ApiBearerAuth()
export class ProductsController {
  constructor(private readonly productsService: ProductsService) {}

  @Post()
  @RequirePermission("products.create")
  @ApiOperation({ summary: "Create a new product" })
  @ApiResponse({ status: 201, description: "Product created successfully" })
  @ApiResponse({
    status: 400,
    description: "Bad request - Validation failed",
    type: ErrorResponseDto,
  })
  @ApiResponse({
    status: 401,
    description: "Unauthorized",
    type: ErrorResponseDto,
  })
  @ApiResponse({
    status: 403,
    description: "Forbidden - Insufficient permissions",
    type: ErrorResponseDto,
  })
  @ApiResponse({
    status: 409,
    description:
      "Conflict - Product with this SKU already exists for this company",
    type: ErrorResponseDto,
  })
  create(
    @TenantClient() tenantClient: PrismaClient,
    @Body() createProductDto: CreateProductDto,
    @Req() req: any,
  ) {
    const userId = req.user?.id;
    return this.productsService.create(tenantClient, createProductDto, userId);
  }

  @Get()
  @RequirePermission("products.read")
  @ApiOperation({ summary: "Get all products" })
  @ApiResponse({ status: 200, description: "Products retrieved successfully" })
  findAll(
    @TenantClient() tenantClient: PrismaClient,
    @Query() queryDto: ProductsQueryDto,
    @Query("page") rawPage?: string,
    @Query("limit") rawLimit?: string,
  ) {
    const { search, category, status, locationId, companyId } = queryDto;
    // Check if page/limit were actually provided in query string (raw values)
    // If not provided, pass undefined to fetch all products
    const page = rawPage ? Number(rawPage) : undefined;
    const limit = rawLimit ? Number(rawLimit) : undefined;
    const paginationDto =
      page !== undefined || limit !== undefined
        ? { page: page ?? 1, limit: limit ?? 100 }
        : undefined;
    return this.productsService.findAll(
      tenantClient,
      paginationDto,
      search,
      category,
      status,
      locationId,
      companyId,
    );
  }

  @Get("debug")
  @RequirePermission("products.read")
  @ApiOperation({ summary: "Debug products - get basic product info" })
  @ApiResponse({
    status: 200,
    description: "Debug info retrieved successfully",
  })
  async debugProducts(@TenantClient() tenantClient: PrismaClient) {
    return this.productsService.debugProducts(tenantClient);
  }

  @Get("pos")
  @RequirePermission("products.read")
  @ApiOperation({ summary: "Get products optimized for POS" })
  @ApiResponse({
    status: 200,
    description: "Products retrieved successfully for POS",
  })
  findForPOS(
    @TenantClient() tenantClient: PrismaClient,
    @Query("locationId") locationId: string,
    @Query("search") search?: string,
    @Query("limit") limit?: number,
  ) {
    return this.productsService.findForPOS(
      tenantClient,
      locationId,
      search,
      limit,
    );
  }

  @Get("categories")
  @RequirePermission("products.read")
  @ApiOperation({ summary: "Get all product categories" })
  @ApiResponse({
    status: 200,
    description: "Categories retrieved successfully",
  })
  getCategories(@TenantClient() tenantClient: PrismaClient) {
    return this.productsService.getCategories(tenantClient);
  }

  @Post("categories")
  @RequirePermission("products.create")
  @ApiOperation({ summary: "Create a new category" })
  @ApiResponse({ status: 201, description: "Category created successfully" })
  @ApiResponse({ status: 400, description: "Bad request" })
  @ApiResponse({ status: 409, description: "Category already exists" })
  createCategory(
    @TenantClient() tenantClient: PrismaClient,
    @Body() body: { name: string },
  ) {
    return this.productsService.createCategory(tenantClient, body.name);
  }

  @Patch("categories/:oldName")
  @RequirePermission("products.update")
  @ApiOperation({ summary: "Update category name" })
  @ApiResponse({ status: 200, description: "Category updated successfully" })
  @ApiResponse({ status: 404, description: "Category not found" })
  @ApiResponse({ status: 409, description: "New category name already exists" })
  updateCategory(
    @TenantClient() tenantClient: PrismaClient,
    @Param("oldName") oldName: string,
    @Body() body: { newName: string },
  ) {
    return this.productsService.updateCategory(
      tenantClient,
      oldName,
      body.newName,
    );
  }

  @Delete("categories/:name")
  @RequirePermission("products.delete")
  @ApiOperation({ summary: "Delete category" })
  @ApiResponse({ status: 200, description: "Category deleted successfully" })
  @ApiResponse({ status: 404, description: "Category not found" })
  deleteCategory(
    @TenantClient() tenantClient: PrismaClient,
    @Param("name") name: string,
  ) {
    return this.productsService.deleteCategory(tenantClient, name);
  }

  @Get("uoms")
  @RequirePermission("products.read")
  @ApiOperation({ summary: "Get all units of measure" })
  @ApiResponse({ status: 200, description: "UOMs retrieved successfully" })
  getUOMs(@TenantClient() tenantClient: PrismaClient) {
    return this.productsService.getUOMs(tenantClient);
  }

  @Get("deleted")
  @RequirePermission("products.read")
  @ApiOperation({ summary: "Get all deleted products" })
  @ApiResponse({
    status: 200,
    description: "Deleted products retrieved successfully",
  })
  getDeletedProducts(@TenantClient() tenantClient: PrismaClient) {
    return this.productsService.getDeletedProducts(tenantClient);
  }

  @Get("bulk-import-history")
  @RequirePermission("products.read")
  @ApiOperation({ summary: "Get bulk import history" })
  @ApiResponse({
    status: 200,
    description: "Bulk import history retrieved successfully",
  })
  @ApiQuery({
    name: "page",
    required: false,
    type: Number,
    description: "Page number",
  })
  @ApiQuery({
    name: "limit",
    required: false,
    type: Number,
    description: "Items per page",
  })
  getBulkImportHistory(
    @TenantClient() tenantClient: PrismaClient,
    @Query("page") page?: string,
    @Query("limit") limit?: string,
  ) {
    const paginationDto =
      page || limit
        ? { page: page ? Number(page) : 1, limit: limit ? Number(limit) : 20 }
        : undefined;
    return this.productsService.getBulkImportHistory(
      tenantClient,
      paginationDto,
    );
  }

  @Get(":id")
  @RequirePermission("products.read")
  @ApiOperation({ summary: "Get product by ID" })
  @ApiResponse({ status: 200, description: "Product retrieved successfully" })
  @ApiResponse({ status: 404, description: "Product not found" })
  findOne(@TenantClient() tenantClient: PrismaClient, @Param("id") id: string) {
    return this.productsService.findOne(tenantClient, id);
  }

  @Patch(":id")
  @RequirePermission("products.update")
  @ApiOperation({ summary: "Update product" })
  @ApiResponse({ status: 200, description: "Product updated successfully" })
  @ApiResponse({ status: 404, description: "Product not found" })
  @ApiResponse({
    status: 409,
    description: "Product with this SKU already exists",
  })
  update(
    @TenantClient() tenantClient: PrismaClient,
    @Param("id") id: string,
    @Body() updateProductDto: UpdateProductDto,
    @Req() req: any,
  ) {
    const userId = req.user?.id;
    return this.productsService.update(
      tenantClient,
      id,
      updateProductDto,
      userId,
    );
  }

  @Delete("bulk")
  @RequirePermission("products.delete")
  @ApiOperation({ summary: "Bulk delete products" })
  @ApiResponse({ status: 200, description: "Products deleted successfully" })
  @ApiResponse({ status: 400, description: "Bad request" })
  @ApiResponse({ status: 409, description: "Some products cannot be deleted" })
  bulkDelete(
    @TenantClient() tenantClient: PrismaClient,
    @Body() bulkDeleteDto: BulkDeleteProductDto,
    @Req() req: any,
  ) {
    const userId = req.user?.id;
    return this.productsService.bulkDelete(
      tenantClient,
      bulkDeleteDto.ids,
      userId,
    );
  }

  @Delete(":id")
  @RequirePermission("products.delete")
  @ApiOperation({ summary: "Soft delete product" })
  @ApiResponse({ status: 200, description: "Product deleted successfully" })
  @ApiResponse({ status: 404, description: "Product not found" })
  @ApiResponse({
    status: 409,
    description: "Cannot delete product with existing stock",
  })
  remove(
    @TenantClient() tenantClient: PrismaClient,
    @Param("id") id: string,
    @Req() req: any,
  ) {
    const userId = req.user?.id;
    return this.productsService.remove(tenantClient, id, userId);
  }

  @Patch(":id/restore")
  @RequirePermission("products.update")
  @ApiOperation({ summary: "Restore deleted product" })
  @ApiResponse({ status: 200, description: "Product restored successfully" })
  @ApiResponse({ status: 404, description: "Product not found" })
  @ApiResponse({ status: 409, description: "Product is not deleted" })
  restoreProduct(
    @TenantClient() tenantClient: PrismaClient,
    @Param("id") id: string,
    @Req() req: any,
  ) {
    const userId = req.user?.id;
    return this.productsService.restoreProduct(tenantClient, id, userId);
  }

  @Delete("bulk/permanent")
  @RequirePermission("products.delete")
  @ApiOperation({ summary: "Bulk permanently delete products" })
  @ApiResponse({
    status: 200,
    description: "Products permanently deleted successfully",
  })
  @ApiResponse({ status: 400, description: "No products selected" })
  @ApiResponse({ status: 404, description: "Some products not found" })
  @ApiResponse({
    status: 409,
    description: "Cannot permanently delete products with existing stock",
  })
  bulkPermanentDelete(
    @TenantClient() tenantClient: PrismaClient,
    @Body() body: { ids: string[] },
  ) {
    return this.productsService.bulkPermanentDelete(tenantClient, body.ids);
  }

  @Delete(":id/permanent")
  @RequirePermission("products.delete")
  @ApiOperation({ summary: "Permanently delete product" })
  @ApiResponse({ status: 200, description: "Product permanently deleted" })
  @ApiResponse({ status: 404, description: "Product not found" })
  @ApiResponse({
    status: 409,
    description: "Cannot permanently delete product with existing stock",
  })
  permanentDelete(
    @TenantClient() tenantClient: PrismaClient,
    @Param("id") id: string,
  ) {
    return this.productsService.permanentDelete(tenantClient, id);
  }

  @Get("bulk-import/template")
  @RequirePermission("products.bulk_import")
  @ApiOperation({ summary: "Download bulk import template" })
  @ApiResponse({ status: 200, description: "Template file downloaded" })
  async downloadTemplate(
    @TenantClient() tenantClient: PrismaClient,
    @Res() res: Response,
  ) {
    const template = await this.productsService.downloadTemplate(tenantClient);

    res.setHeader("Content-Type", template.contentType);
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="${template.filename}"`,
    );
    res.send(template.content);
  }

  @Post("bulk-import/preview")
  @RequirePermission("products.bulk_import")
  @Throttle({ default: { limit: 10, ttl: 3600000 } }) // 10 per hour
  @UseInterceptors(FileInterceptor("file", multerConfig))
  @ApiConsumes("multipart/form-data")
  @ApiOperation({ summary: "Preview bulk import data" })
  @ApiResponse({ status: 200, description: "Preview data generated" })
  @ApiResponse({ status: 400, description: "Invalid file format" })
  previewBulkImport(
    @TenantClient() tenantClient: PrismaClient,
    @UploadedFile() file: Express.Multer.File,
  ) {
    // Validate file
    validateFile(
      file,
      [...ALLOWED_MIME_TYPES.csv, ...ALLOWED_MIME_TYPES.excel],
      MAX_FILE_SIZE.excel,
    );
    return this.productsService.previewBulkImport(tenantClient, file);
  }

  @Post("bulk-import")
  @RequirePermission("products.bulk_import")
  @Throttle({ default: { limit: 5, ttl: 3600000 } }) // 5 per hour
  @UseInterceptors(FileInterceptor("file", multerConfig))
  @ApiConsumes("multipart/form-data")
  @ApiOperation({ summary: "Bulk import products" })
  @ApiResponse({ status: 200, description: "Products imported successfully" })
  @ApiResponse({ status: 400, description: "Invalid file format" })
  bulkImport(
    @TenantClient() tenantClient: PrismaClient,
    @UploadedFile() file: Express.Multer.File,
    @Req() req: any,
  ) {
    // Validate file
    validateFile(
      file,
      [...ALLOWED_MIME_TYPES.csv, ...ALLOWED_MIME_TYPES.excel],
      MAX_FILE_SIZE.excel,
    );
    const userId = req.user?.id;
    return this.productsService.bulkImport(tenantClient, file, userId);
  }

  @Get("barcode/:barcode")
  @RequirePermission("products.read")
  @ApiOperation({ summary: "Find product by barcode" })
  @ApiResponse({ status: 200, description: "Product found" })
  @ApiResponse({ status: 404, description: "Product not found" })
  findByBarcode(
    @TenantClient() tenantClient: PrismaClient,
    @Param("barcode") barcode: string,
  ) {
    return this.productsService.findByBarcode(tenantClient, barcode);
  }

  @Post("bulk")
  @RequirePermission("products.create")
  @ApiOperation({ summary: "Bulk create products" })
  @ApiResponse({ status: 201, description: "Products created successfully" })
  @ApiResponse({ status: 400, description: "Bad request" })
  @ApiResponse({ status: 409, description: "Some products already exist" })
  bulkCreate(
    @TenantClient() tenantClient: PrismaClient,
    @Body() bulkCreateDto: BulkCreateProductDto,
  ) {
    return this.productsService.bulkCreate(
      tenantClient,
      bulkCreateDto.products,
    );
  }

  @Patch("bulk")
  @RequirePermission("products.update")
  @ApiOperation({ summary: "Bulk update products" })
  @ApiResponse({ status: 200, description: "Products updated successfully" })
  @ApiResponse({ status: 400, description: "Bad request" })
  bulkUpdate(
    @TenantClient() tenantClient: PrismaClient,
    @Body() bulkUpdateDto: BulkUpdateProductDto,
  ) {
    return this.productsService.bulkUpdate(tenantClient, bulkUpdateDto.updates);
  }

  @Patch(":id/toggle-active")
  @RequirePermission("products.update")
  @ApiOperation({ summary: "Toggle product active status" })
  @ApiResponse({
    status: 200,
    description: "Product status toggled successfully",
  })
  @ApiResponse({ status: 404, description: "Product not found" })
  toggleActive(
    @TenantClient() tenantClient: PrismaClient,
    @Param("id") id: string,
  ) {
    return this.productsService.toggleActive(tenantClient, id);
  }

  @Get("performance/analytics")
  @RequirePermission("products.read")
  @ApiOperation({ summary: "Get product performance analytics" })
  @ApiResponse({
    status: 200,
    description: "Performance data retrieved successfully",
  })
  @ApiQuery({
    name: "category",
    required: false,
    description: "Filter by category",
  })
  @ApiQuery({
    name: "supplierId",
    required: false,
    description: "Filter by supplier ID",
  })
  getPerformance(
    @TenantClient() tenantClient: PrismaClient,
    @Query("category") category?: string,
    @Query("supplierId") supplierId?: string,
  ) {
    return this.productsService.getProductPerformance(tenantClient, {
      category,
      supplierId,
    });
  }
}
