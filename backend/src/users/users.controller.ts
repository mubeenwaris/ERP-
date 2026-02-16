import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Delete,
  Put,
  UseGuards,
  Query,
} from "@nestjs/common";
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
} from "@nestjs/swagger";
import { UsersService } from "./users.service";
import { CreateUserDto } from "./dto/create-user.dto";
import { UpdateUserDto } from "./dto/update-user.dto";
import { UserFiltersDto } from "./dto/user-filters.dto";
import { ChangeUserStatusDto } from "./dto/change-user-status.dto";
import { ResetPasswordDto } from "./dto/reset-password.dto";
import { ChangeUserRoleDto } from "./dto/change-user-role.dto";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard";
import { PermissionsGuard } from "./guards/permissions.guard";
import { RequirePermission } from "./decorators/permissions.decorator";
import { CurrentUser } from "./decorators/current-user.decorator";
import { TenantClient } from "../common/decorators/tenant-client.decorator";
import { PrismaClient } from "@prisma/client";

@ApiTags("Users")
@Controller("users")
@UseGuards(JwtAuthGuard, PermissionsGuard)
@ApiBearerAuth()
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Post()
  @RequirePermission("users.create")
  @ApiOperation({ summary: "Create a new user" })
  @ApiResponse({ status: 201, description: "User created successfully" })
  @ApiResponse({ status: 400, description: "Bad request - validation error" })
  @ApiResponse({
    status: 403,
    description: "Forbidden - insufficient permissions",
  })
  @ApiResponse({
    status: 409,
    description: "User with this email already exists",
  })
  create(
    @Body() createUserDto: CreateUserDto,
    @TenantClient() tenantClient: PrismaClient,
    @CurrentUser() user: any,
  ) {
    return this.usersService.create(tenantClient, createUserDto, user.id);
  }

  @Get()
  @RequirePermission("users.read")
  @ApiOperation({ summary: "Get all users with filters" })
  @ApiResponse({ status: 200, description: "Users retrieved successfully" })
  @ApiResponse({
    status: 403,
    description: "Forbidden - insufficient permissions",
  })
  findAll(
    @Query() filters: UserFiltersDto,
    @TenantClient() tenantClient: PrismaClient,
  ) {
    return this.usersService.findAll(tenantClient, filters);
  }

  @Get("me")
  @ApiOperation({ summary: "Get current user profile" })
  @ApiResponse({
    status: 200,
    description: "User profile retrieved successfully",
  })
  getCurrentUser(
    @TenantClient() tenantClient: PrismaClient,
    @CurrentUser() user: any,
  ) {
    return this.usersService.getCurrentUser(tenantClient, user.id);
  }

  @Get(":id")
  @RequirePermission("users.read")
  @ApiOperation({ summary: "Get user by ID" })
  @ApiResponse({ status: 200, description: "User retrieved successfully" })
  @ApiResponse({
    status: 403,
    description: "Forbidden - insufficient permissions",
  })
  @ApiResponse({ status: 404, description: "User not found" })
  findOne(@Param("id") id: string, @TenantClient() tenantClient: PrismaClient) {
    return this.usersService.findOne(tenantClient, id);
  }

  @Put(":id")
  @RequirePermission("users.update")
  @ApiOperation({ summary: "Update user" })
  @ApiResponse({ status: 200, description: "User updated successfully" })
  @ApiResponse({ status: 400, description: "Bad request - validation error" })
  @ApiResponse({
    status: 403,
    description: "Forbidden - insufficient permissions",
  })
  @ApiResponse({ status: 404, description: "User not found" })
  @ApiResponse({ status: 409, description: "Email already exists" })
  update(
    @Param("id") id: string,
    @Body() updateUserDto: UpdateUserDto,
    @TenantClient() tenantClient: PrismaClient,
    @CurrentUser() user: any,
  ) {
    return this.usersService.update(tenantClient, id, updateUserDto, user.id);
  }

  @Delete(":id")
  @RequirePermission("users.delete")
  @ApiOperation({ summary: "Deactivate user (soft delete)" })
  @ApiResponse({ status: 200, description: "User deactivated successfully" })
  @ApiResponse({ status: 400, description: "Cannot delete own account" })
  @ApiResponse({
    status: 403,
    description: "Forbidden - insufficient permissions",
  })
  @ApiResponse({ status: 404, description: "User not found" })
  remove(
    @Param("id") id: string,
    @TenantClient() tenantClient: PrismaClient,
    @CurrentUser() user: any,
  ) {
    return this.usersService.remove(tenantClient, id, user.id);
  }

  @Put(":id/status")
  @RequirePermission("users.update")
  @ApiOperation({ summary: "Change user status" })
  @ApiResponse({ status: 200, description: "User status updated successfully" })
  @ApiResponse({
    status: 400,
    description: "Bad request - validation error or cannot change own status",
  })
  @ApiResponse({
    status: 403,
    description: "Forbidden - insufficient permissions",
  })
  @ApiResponse({ status: 404, description: "User not found" })
  changeStatus(
    @Param("id") id: string,
    @Body() statusDto: ChangeUserStatusDto,
    @TenantClient() tenantClient: PrismaClient,
    @CurrentUser() user: any,
  ) {
    return this.usersService.changeStatus(tenantClient, id, statusDto, user.id);
  }

  @Put(":id/password")
  @RequirePermission("users.update")
  @ApiOperation({ summary: "Reset user password (admin only)" })
  @ApiResponse({ status: 200, description: "Password reset successfully" })
  @ApiResponse({ status: 400, description: "Bad request - validation error" })
  @ApiResponse({
    status: 403,
    description: "Forbidden - insufficient permissions",
  })
  @ApiResponse({ status: 404, description: "User not found" })
  resetPassword(
    @Param("id") id: string,
    @Body() passwordDto: ResetPasswordDto,
    @TenantClient() tenantClient: PrismaClient,
    @CurrentUser() user: any,
  ) {
    return this.usersService.resetPassword(
      tenantClient,
      id,
      passwordDto,
      user.id,
    );
  }

  @Put(":id/role")
  @RequirePermission("users.manage_roles")
  @ApiOperation({ summary: "Change user role" })
  @ApiResponse({ status: 200, description: "User role updated successfully" })
  @ApiResponse({
    status: 400,
    description: "Bad request - validation error or cannot change own role",
  })
  @ApiResponse({
    status: 403,
    description: "Forbidden - insufficient permissions",
  })
  @ApiResponse({ status: 404, description: "User not found" })
  changeRole(
    @Param("id") id: string,
    @Body() roleDto: ChangeUserRoleDto,
    @TenantClient() tenantClient: PrismaClient,
    @CurrentUser() user: any,
  ) {
    return this.usersService.changeRole(tenantClient, id, roleDto, user.id);
  }

  @Get(":id/permissions")
  @RequirePermission("users.read")
  @ApiOperation({ summary: "Get user permissions" })
  @ApiResponse({
    status: 200,
    description: "User permissions retrieved successfully",
  })
  @ApiResponse({
    status: 403,
    description: "Forbidden - insufficient permissions",
  })
  @ApiResponse({ status: 404, description: "User not found" })
  getUserPermissions(
    @Param("id") id: string,
    @TenantClient() tenantClient: PrismaClient,
  ) {
    return this.usersService.getUserPermissions(tenantClient, id);
  }
}
