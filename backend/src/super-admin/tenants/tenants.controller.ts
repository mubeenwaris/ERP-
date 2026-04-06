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
  BadRequestException,
  Request,
} from "@nestjs/common";
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiQuery,
  ApiParam,
} from "@nestjs/swagger";
import { SuperAdminJwtAuthGuard } from "../auth/guards/super-admin-jwt-auth.guard";
import { TenantsService } from "./tenants.service";
import { CreateTenantDto } from "./dto/create-tenant.dto";
import { UpdateTenantDto } from "./dto/update-tenant.dto";
import { TenantFiltersDto } from "./dto/tenant-filters.dto";
import { SuperAdminChangePasswordDto } from "./dto/super-admin-change-password.dto";
import { UpdateBrandingDto } from "../../auth/dto/update-branding.dto";
import { FileInterceptor } from "@nestjs/platform-express";
import { memoryStorage } from "multer";
import { Express } from "express";

const brandingUploadOptions = {
  storage: memoryStorage(),
  limits: { fileSize: 2 * 1024 * 1024 },
  fileFilter: (_: any, file: Express.Multer.File, cb: CallableFunction) => {
    const allowed = ["image/png", "image/jpeg", "image/webp"];
    if (allowed.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(
        new BadRequestException("Only PNG, JPEG, and WEBP files are allowed."),
        false,
      );
    }
  },
};

@ApiTags("Super Admin - Tenants")
@Controller("super-admin/tenants")
@UseGuards(SuperAdminJwtAuthGuard)
@ApiBearerAuth()
export class TenantsController {
  constructor(private readonly tenantsService: TenantsService) {}

  @Post()
  @ApiOperation({ summary: "Create a new tenant" })
  @ApiResponse({ status: 201, description: "Tenant created successfully" })
  @ApiResponse({ status: 400, description: "Bad request" })
  @ApiResponse({ status: 409, description: "Tenant already exists" })
  create(@Body() createTenantDto: CreateTenantDto) {
    return this.tenantsService.create(createTenantDto);
  }

  @Get()
  @ApiOperation({ summary: "Get all tenants" })
  @ApiQuery({ name: "page", required: false, type: Number })
  @ApiQuery({ name: "limit", required: false, type: Number })
  @ApiQuery({ name: "search", required: false, type: String })
  @ApiQuery({ name: "isActive", required: false, type: Boolean })
  @ApiQuery({ name: "isSuspended", required: false, type: Boolean })
  @ApiQuery({
    name: "subscriptionType",
    required: false,
    enum: ["MONTHLY", "PERMANENT", "YEARLY", "TRIAL"],
  })
  findAll(
    @Query("page") page?: string,
    @Query("limit") limit?: string,
    @Query("search") search?: string,
    @Query("isActive") isActive?: string,
    @Query("isSuspended") isSuspended?: string,
    @Query("subscriptionType") subscriptionType?: string,
  ) {
    const pageNum = page && page.trim() !== "" ? Number(page) : undefined;
    const limitNum = limit && limit.trim() !== "" ? Number(limit) : undefined;

    return this.tenantsService.findAll({
      page: pageNum,
      limit: limitNum,
      search: search && search.trim() !== "" ? search : undefined,
      isActive:
        isActive === undefined || isActive === ""
          ? undefined
          : isActive === "true",
      isSuspended:
        isSuspended === undefined || isSuspended === ""
          ? undefined
          : isSuspended === "true",
      subscriptionType:
        subscriptionType && subscriptionType.trim() !== ""
          ? (subscriptionType as any)
          : undefined,
    });
  }

  @Get("deleted")
  @ApiOperation({ summary: "Get soft-deleted tenants" })
  @ApiQuery({ name: "page", required: false, type: Number })
  @ApiQuery({ name: "limit", required: false, type: Number })
  findDeleted(@Query("page") page?: string, @Query("limit") limit?: string) {
    const pageNum = page && page.trim() !== "" ? Number(page) : undefined;
    const limitNum = limit && limit.trim() !== "" ? Number(limit) : undefined;
    return this.tenantsService.findDeleted({ page: pageNum, limit: limitNum });
  }

  @Get(":id")
  @ApiOperation({ summary: "Get tenant by ID" })
  @ApiParam({ name: "id", description: "Tenant ID" })
  @ApiResponse({ status: 200, description: "Tenant found" })
  @ApiResponse({ status: 404, description: "Tenant not found" })
  findOne(@Param("id") id: string) {
    return this.tenantsService.findOne(id);
  }

  @Patch(":id")
  @ApiOperation({ summary: "Update tenant" })
  @ApiParam({ name: "id", description: "Tenant ID" })
  @ApiResponse({ status: 200, description: "Tenant updated successfully" })
  @ApiResponse({ status: 404, description: "Tenant not found" })
  update(@Param("id") id: string, @Body() updateTenantDto: UpdateTenantDto) {
    return this.tenantsService.update(id, updateTenantDto);
  }

  @Patch(":id/restore")
  @ApiOperation({ summary: "Restore a soft-deleted tenant" })
  @ApiParam({ name: "id", description: "Tenant ID" })
  @ApiResponse({ status: 200, description: "Tenant restored successfully" })
  restore(@Param("id") id: string) {
    return this.tenantsService.restoreTenant(id);
  }

  @Delete(":id")
  @ApiOperation({ summary: "Soft delete tenant" })
  @ApiParam({ name: "id", description: "Tenant ID" })
  @ApiResponse({ status: 200, description: "Tenant deleted successfully" })
  @ApiResponse({ status: 404, description: "Tenant not found" })
  remove(@Param("id") id: string) {
    return this.tenantsService.remove(id);
  }

  @Patch(":id/suspend")
  @ApiOperation({ summary: "Suspend tenant" })
  @ApiParam({ name: "id", description: "Tenant ID" })
  @ApiResponse({ status: 200, description: "Tenant suspended successfully" })
  suspend(
    @Param("id") id: string,
    @Body() body?: { reason?: string },
    @Request() req?: any,
  ) {
    return this.tenantsService.suspend(id, body?.reason, req?.user?.email);
  }

  @Patch(":id/activate")
  @ApiOperation({ summary: "Activate tenant" })
  @ApiParam({ name: "id", description: "Tenant ID" })
  @ApiResponse({ status: 200, description: "Tenant activated successfully" })
  activate(@Param("id") id: string, @Request() req?: any) {
    return this.tenantsService.activate(id, req?.user?.email);
  }

  @Post(":id/unsuspend")
  @ApiOperation({ summary: "Unsuspend tenant (backward-compatible alias)" })
  @ApiParam({ name: "id", description: "Tenant ID" })
  @ApiResponse({ status: 200, description: "Tenant unsuspended successfully" })
  unsuspend(@Param("id") id: string, @Request() req?: any) {
    return this.tenantsService.activate(id, req?.user?.email);
  }

  @Get(":id/users/:userEmail/password")
  @ApiOperation({ summary: "View tenant user password" })
  @ApiParam({
    name: "id",
    description: "Tenant identifier (UUID or short code)",
  })
  @ApiParam({
    name: "userEmail",
    description: "Tenant user email (URL encoded)",
  })
  viewUserPassword(
    @Param("id") id: string,
    @Param("userEmail") userEmailParam: string,
  ) {
    const userEmail = decodeURIComponent(userEmailParam);
    return this.tenantsService.getTenantUserPassword(id, userEmail);
  }

  @Post(":id/users/:userEmail/password")
  @ApiOperation({ summary: "Change tenant user password" })
  @ApiParam({
    name: "id",
    description: "Tenant identifier (UUID or short code)",
  })
  @ApiParam({
    name: "userEmail",
    description: "Tenant user email (URL encoded)",
  })
  updateUserPassword(
    @Param("id") id: string,
    @Param("userEmail") userEmailParam: string,
    @Body() dto: SuperAdminChangePasswordDto,
  ) {
    const userEmail = decodeURIComponent(userEmailParam);
    return this.tenantsService.updateTenantUserPassword(
      id,
      userEmail,
      dto.newPassword,
      "SUPER_ADMIN",
    );
  }

  @Get(":id/branding")
  @ApiOperation({ summary: "View tenant branding settings" })
  @ApiParam({
    name: "id",
    description: "Tenant identifier (UUID or short code)",
  })
  getBranding(@Param("id") id: string) {
    return this.tenantsService.getTenantBranding(id);
  }

  @Patch(":id/branding")
  @ApiOperation({ summary: "Update tenant branding (name/logo)" })
  @ApiParam({
    name: "id",
    description: "Tenant identifier (UUID or short code)",
  })
  @UseInterceptors(FileInterceptor("logo", brandingUploadOptions))
  updateBranding(
    @Param("id") id: string,
    @Body() dto: UpdateBrandingDto,
    @UploadedFile() logo?: Express.Multer.File,
  ) {
    return this.tenantsService.updateTenantBranding(id, dto, logo);
  }

  @Delete(":id/permanent")
  @ApiOperation({
    summary: "Hard delete tenant (remove from master and wipe tenant DB)",
  })
  @ApiParam({ name: "id", description: "Tenant ID" })
  @ApiResponse({ status: 200, description: "Tenant permanently deleted" })
  @ApiResponse({ status: 404, description: "Tenant not found" })
  permanentRemove(@Param("id") id: string) {
    return this.tenantsService.permanentDelete(id);
  }

  @Post(":id/update-schema")
  @ApiOperation({ summary: "Update tenant database schema to latest version" })
  @ApiParam({
    name: "id",
    description: "Tenant identifier (UUID or short code)",
  })
  @ApiResponse({ status: 200, description: "Schema updated successfully" })
  @ApiResponse({ status: 404, description: "Tenant not found" })
  @ApiResponse({ status: 400, description: "Bad request or update failed" })
  updateSchema(@Param("id") id: string) {
    return this.tenantsService.updateTenantSchema(id);
  }

  @Post("update-schema/all")
  @ApiOperation({ summary: "Update database schema for all active tenants" })
  @ApiResponse({ status: 200, description: "Bulk schema update completed" })
  updateAllSchemas() {
    return this.tenantsService.updateAllTenantsSchema();
  }
}
