import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Param,
  Body,
  UseGuards,
} from "@nestjs/common";
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
} from "@nestjs/swagger";
import { PermissionsService } from "./permissions.service";
import { UpdateRolePermissionsDto } from "../dto/update-role-permissions.dto";
import { CreateCustomRoleDto } from "../dto/create-custom-role.dto";
import { UpdateCustomRoleDto } from "../dto/update-custom-role.dto";
import { JwtAuthGuard } from "../../auth/guards/jwt-auth.guard";
import { PermissionsGuard } from "../guards/permissions.guard";
import { RequirePermission } from "../decorators/permissions.decorator";
import { TenantClient } from "../../common/decorators/tenant-client.decorator";
import { CurrentUser } from "../decorators/current-user.decorator";
import { PrismaClient, UserRole } from "@prisma/client";

@ApiTags("Permissions")
@Controller("permissions")
@UseGuards(JwtAuthGuard, PermissionsGuard)
@ApiBearerAuth()
export class PermissionsController {
  constructor(private readonly permissionsService: PermissionsService) {}

  @Get()
  @RequirePermission("settings.manage_roles")
  @ApiOperation({ summary: "Get all permissions grouped by module" })
  @ApiResponse({
    status: 200,
    description: "Permissions retrieved successfully",
  })
  @ApiResponse({
    status: 403,
    description: "Forbidden - insufficient permissions",
  })
  getAllPermissions(@TenantClient() tenantClient: PrismaClient) {
    return this.permissionsService.getAllPermissions(tenantClient);
  }

  @Get("modules")
  @RequirePermission("settings.manage_roles")
  @ApiOperation({ summary: "Get all permission modules" })
  @ApiResponse({
    status: 200,
    description: "Modules retrieved successfully",
  })
  @ApiResponse({
    status: 403,
    description: "Forbidden - insufficient permissions",
  })
  getModules(@TenantClient() tenantClient: PrismaClient) {
    return this.permissionsService.getModules(tenantClient);
  }

  @Get("roles/:role")
  @RequirePermission("settings.manage_roles")
  @ApiOperation({ summary: "Get permissions for a specific role" })
  @ApiResponse({
    status: 200,
    description: "Role permissions retrieved successfully",
  })
  @ApiResponse({ status: 400, description: "Bad request - invalid role" })
  @ApiResponse({
    status: 403,
    description: "Forbidden - insufficient permissions",
  })
  getRolePermissions(
    @Param("role") role: UserRole,
    @TenantClient() tenantClient: PrismaClient,
  ) {
    return this.permissionsService.getRolePermissions(tenantClient, role);
  }

  @Put("roles/:role")
  @RequirePermission("settings.manage_roles")
  @ApiOperation({ summary: "Update permissions for a role" })
  @ApiResponse({
    status: 200,
    description: "Role permissions updated successfully",
  })
  @ApiResponse({
    status: 400,
    description: "Bad request - validation error or invalid role",
  })
  @ApiResponse({
    status: 403,
    description: "Forbidden - insufficient permissions",
  })
  @ApiResponse({
    status: 404,
    description: "One or more permissions not found",
  })
  updateRolePermissions(
    @Param("role") role: UserRole,
    @Body() permissionsDto: UpdateRolePermissionsDto,
    @TenantClient() tenantClient: PrismaClient,
    @CurrentUser() user: any,
  ) {
    return this.permissionsService.updateRolePermissions(
      tenantClient,
      role,
      permissionsDto.permissionIds,
      user.id,
    );
  }

  // Custom Roles Endpoints
  @Post("custom-roles")
  @RequirePermission("settings.manage_roles")
  @ApiOperation({ summary: "Create a new custom role" })
  @ApiResponse({
    status: 201,
    description: "Custom role created successfully",
  })
  @ApiResponse({ status: 400, description: "Bad request - validation error" })
  @ApiResponse({
    status: 403,
    description: "Forbidden - insufficient permissions",
  })
  @ApiResponse({
    status: 404,
    description: "One or more permission IDs not found",
  })
  @ApiResponse({
    status: 409,
    description: "Custom role with this name already exists",
  })
  createCustomRole(
    @Body() createDto: CreateCustomRoleDto,
    @TenantClient() tenantClient: PrismaClient,
    @CurrentUser() user: any,
  ) {
    return this.permissionsService.createCustomRole(
      tenantClient,
      createDto,
      user.id,
    );
  }

  @Get("roles")
  @RequirePermission("users.create")
  @ApiOperation({ summary: "Get all available standard roles" })
  @ApiResponse({
    status: 200,
    description: "Standard roles retrieved successfully",
  })
  @ApiResponse({
    status: 403,
    description: "Forbidden - insufficient permissions",
  })
  getAvailableRoles() {
    // Return all standard UserRole enum values
    const roles = Object.values(UserRole).map((role) => ({
      value: role,
      label: role.charAt(0) + role.slice(1).toLowerCase().replace(/_/g, " "),
      description: this.getRoleDescription(role),
    }));
    return roles;
  }

  private getRoleDescription(role: UserRole): string {
    const descriptions: Record<UserRole, string> = {
      ADMIN: "Full system access with all permissions",
      MANAGER: "Management access with most administrative permissions",
      SALES_PERSON: "Sales and POS operations with customer management",
      CASHIER: "Cash handling and transaction processing",
      WAREHOUSE_STAFF: "Inventory and stock management operations",
      ACCOUNTANT: "Financial records and reporting access",
      VIEWER: "Read-only access to view data",
      STAFF: "Basic operational access",
    };
    return descriptions[role] || "Standard user role";
  }

  @Get("custom-roles")
  @RequirePermission("settings.manage_roles")
  @ApiOperation({ summary: "Get all custom roles" })
  @ApiResponse({
    status: 200,
    description: "Custom roles retrieved successfully",
  })
  @ApiResponse({
    status: 403,
    description: "Forbidden - insufficient permissions",
  })
  getAllCustomRoles(@TenantClient() tenantClient: PrismaClient) {
    return this.permissionsService.getAllCustomRoles(tenantClient);
  }

  @Get("custom-roles/:id")
  @RequirePermission("settings.manage_roles")
  @ApiOperation({ summary: "Get a custom role by ID" })
  @ApiResponse({
    status: 200,
    description: "Custom role retrieved successfully",
  })
  @ApiResponse({ status: 400, description: "Bad request - invalid ID format" })
  @ApiResponse({
    status: 403,
    description: "Forbidden - insufficient permissions",
  })
  @ApiResponse({ status: 404, description: "Custom role not found" })
  getCustomRoleById(
    @Param("id") id: string,
    @TenantClient() tenantClient: PrismaClient,
  ) {
    return this.permissionsService.getCustomRoleById(tenantClient, id);
  }

  @Get("custom-roles/:id/permissions")
  @RequirePermission("settings.manage_roles")
  @ApiOperation({ summary: "Get permissions for a custom role" })
  @ApiResponse({
    status: 200,
    description: "Custom role permissions retrieved successfully",
  })
  @ApiResponse({ status: 400, description: "Bad request - invalid ID format" })
  @ApiResponse({
    status: 403,
    description: "Forbidden - insufficient permissions",
  })
  @ApiResponse({ status: 404, description: "Custom role not found" })
  getCustomRolePermissions(
    @Param("id") id: string,
    @TenantClient() tenantClient: PrismaClient,
  ) {
    return this.permissionsService.getCustomRolePermissions(tenantClient, id);
  }

  @Put("custom-roles/:id")
  @RequirePermission("settings.manage_roles")
  @ApiOperation({ summary: "Update a custom role" })
  @ApiResponse({
    status: 200,
    description: "Custom role updated successfully",
  })
  @ApiResponse({
    status: 400,
    description: "Bad request - validation error or invalid ID format",
  })
  @ApiResponse({
    status: 403,
    description: "Forbidden - insufficient permissions",
  })
  @ApiResponse({
    status: 404,
    description: "Custom role not found or permission IDs not found",
  })
  updateCustomRole(
    @Param("id") id: string,
    @Body() updateDto: UpdateCustomRoleDto,
    @TenantClient() tenantClient: PrismaClient,
    @CurrentUser() user: any,
  ) {
    return this.permissionsService.updateCustomRole(
      tenantClient,
      id,
      updateDto,
      user.id,
    );
  }

  @Delete("custom-roles/:id")
  @RequirePermission("settings.manage_roles")
  @ApiOperation({ summary: "Delete a custom role" })
  @ApiResponse({
    status: 200,
    description: "Custom role deleted successfully",
  })
  @ApiResponse({
    status: 400,
    description: "Bad request - invalid ID format or role in use",
  })
  @ApiResponse({
    status: 403,
    description: "Forbidden - insufficient permissions",
  })
  @ApiResponse({ status: 404, description: "Custom role not found" })
  deleteCustomRole(
    @Param("id") id: string,
    @TenantClient() tenantClient: PrismaClient,
  ) {
    return this.permissionsService.deleteCustomRole(tenantClient, id);
  }
}
