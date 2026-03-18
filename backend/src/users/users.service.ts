import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ConflictException,
  Logger,
} from "@nestjs/common";
import { PrismaClient, UserRole, UserStatus } from "@prisma/client";
import * as bcrypt from "bcrypt";
import { CreateUserDto } from "./dto/create-user.dto";
import { UpdateUserDto } from "./dto/update-user.dto";
import { UserFiltersDto } from "./dto/user-filters.dto";
import { ChangeUserStatusDto } from "./dto/change-user-status.dto";
import { ResetPasswordDto } from "./dto/reset-password.dto";
import { ChangeUserRoleDto } from "./dto/change-user-role.dto";
import {
  createPaginatedResponse,
  getPaginationParams,
} from "../common/utils/pagination.helper";
import { PermissionsService } from "./permissions/permissions.service";

@Injectable()
export class UsersService {
  private readonly logger = new Logger(UsersService.name);

  constructor(private readonly permissionsService: PermissionsService) {}

  /**
   * Create a new user in tenant database
   * @param tenantClient - Tenant Prisma client
   * @param createUserDto - User creation data
   * @param createdBy - ID of user creating this user
   */
  async create(
    tenantClient: PrismaClient,
    createUserDto: CreateUserDto,
    createdBy: string,
  ) {
    if (!tenantClient) {
      throw new BadRequestException("Tenant client is required");
    }

    // Validate role exists (must be a valid UserRole enum value)
    const selectedRole = createUserDto.role || UserRole.STAFF;
    if (!Object.values(UserRole).includes(selectedRole)) {
      throw new BadRequestException(
        `Invalid role: ${selectedRole}. Must be one of: ${Object.values(UserRole).join(", ")}`,
      );
    }

    // Check if email already exists
    const existingUser = await tenantClient.user.findUnique({
      where: { email: createUserDto.email },
    });

    if (existingUser) {
      throw new ConflictException("User with this email already exists");
    }

    // Validate password is provided and meets requirements
    if (!createUserDto.password || createUserDto.password.length < 8) {
      throw new BadRequestException(
        "Password must be at least 8 characters long",
      );
    }

    const { password: rawPassword, ...userData } = createUserDto;
    const password = await bcrypt.hash(rawPassword, 10);

    // Create user with role assignment
    const user = await tenantClient.user.create({
      data: {
        ...userData,
        password,
        role: selectedRole,
        status: userData.status || UserStatus.ACTIVE,
        createdBy,
        emailVerified: true,
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        status: true,
        phone: true,
        avatar: true,
        createdAt: true,
        updatedAt: true,
        createdBy: true,
      },
    });

    // Permissions are automatically inherited from RolePermission table
    // No need to explicitly assign - they're checked via getUserEffectivePermissions
    // The role-permission mappings are managed in the Roles & Permissions settings module

    this.logger.log(
      `User created: ${user.email} with role ${user.role} by user ${createdBy}`,
    );
    return user;
  }

  /**
   * Get all users from tenant database with filters
   * @param tenantClient - Tenant Prisma client
   * @param filters - Filter and pagination parameters
   */
  async findAll(tenantClient: PrismaClient, filters: UserFiltersDto) {
    if (!tenantClient) {
      throw new BadRequestException("Tenant client is required");
    }

    const { page = 1, limit = 10, role, status, search } = filters;
    const { skip, take } = getPaginationParams(page, limit);

    // Build where clause
    const where: any = {};

    if (role) {
      where.role = role;
    }

    if (status) {
      where.status = status;
    }

    if (search) {
      where.OR = [
        { name: { contains: search, mode: "insensitive" } },
        { email: { contains: search, mode: "insensitive" } },
      ];
    }

    const [users, total] = await Promise.all([
      tenantClient.user.findMany({
        where,
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          status: true,
          phone: true,
          avatar: true,
          lastLoginAt: true,
          lastActivityAt: true,
          createdAt: true,
          updatedAt: true,
          createdBy: true,
          createdByUser: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
        },
        orderBy: { createdAt: "desc" },
        skip,
        take,
      }),
      tenantClient.user.count({ where }),
    ]);

    return createPaginatedResponse(users, total, page, limit);
  }

  /**
   * Get user by ID from tenant database
   * @param tenantClient - Tenant Prisma client
   * @param id - User ID
   */
  async findOne(tenantClient: PrismaClient, id: string) {
    if (!tenantClient) {
      throw new BadRequestException("Tenant client is required");
    }

    const user = await tenantClient.user.findUnique({
      where: { id },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        status: true,
        phone: true,
        avatar: true,
        lastLoginAt: true,
        lastActivityAt: true,
        emailVerified: true,
        createdAt: true,
        updatedAt: true,
        createdBy: true,
        createdByUser: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    });

    if (!user) {
      throw new NotFoundException("User not found");
    }

    return user;
  }

  /**
   * Find user by email from tenant database
   * @param tenantClient - Tenant Prisma client
   * @param email - User email
   */
  async findByEmail(tenantClient: PrismaClient, email: string) {
    if (!tenantClient) {
      throw new BadRequestException("Tenant client is required");
    }

    return tenantClient.user.findUnique({
      where: { email },
    });
  }

  /**
   * Get current user profile
   * @param tenantClient - Tenant Prisma client
   * @param userId - User ID
   */
  async getCurrentUser(tenantClient: PrismaClient, userId: string) {
    return this.findOne(tenantClient, userId);
  }

  /**
   * Update user in tenant database
   * @param tenantClient - Tenant Prisma client
   * @param id - User ID
   * @param updateUserDto - Update data
   * @param updatedBy - ID of user making the update
   */
  async update(
    tenantClient: PrismaClient,
    id: string,
    updateUserDto: UpdateUserDto,
    updatedBy: string,
  ) {
    if (!tenantClient) {
      throw new BadRequestException("Tenant client is required");
    }

    // Check if user exists
    const existingUser = await tenantClient.user.findUnique({
      where: { id },
    });

    if (!existingUser) {
      throw new NotFoundException("User not found");
    }

    const { password, email, ...userData } = updateUserDto;

    // If email is being updated, check for conflicts
    if (email && email !== existingUser.email) {
      const emailExists = await tenantClient.user.findUnique({
        where: { email },
      });

      if (emailExists) {
        throw new ConflictException("User with this email already exists");
      }
    }

    const updateData: any = { ...userData };

    if (email) {
      updateData.email = email;
    }

    if (password) {
      updateData.password = await bcrypt.hash(password, 10);
      updateData.passwordChangedAt = new Date();
    }

    const user = await tenantClient.user.update({
      where: { id },
      data: updateData,
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        status: true,
        phone: true,
        avatar: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    this.logger.log(`User updated: ${user.email} by user ${updatedBy}`);
    return user;
  }

  /**
   * Delete/Deactivate user from tenant database
   * @param tenantClient - Tenant Prisma client
   * @param id - User ID
   * @param deletedBy - ID of user performing the deletion
   */
  async remove(tenantClient: PrismaClient, id: string, deletedBy: string) {
    if (!tenantClient) {
      throw new BadRequestException("Tenant client is required");
    }

    // Check if user exists
    const user = await tenantClient.user.findUnique({
      where: { id },
    });

    if (!user) {
      throw new NotFoundException("User not found");
    }

    // Prevent self-deletion
    if (id === deletedBy) {
      throw new BadRequestException("You cannot delete your own account");
    }

    // Soft delete by setting status to INACTIVE instead of hard delete
    await tenantClient.user.update({
      where: { id },
      data: {
        status: UserStatus.INACTIVE,
        deletedAt: new Date(),
      },
    });

    this.logger.log(`User deactivated: ${user.email} by user ${deletedBy}`);
    return { message: "User deactivated successfully" };
  }

  /**
   * Change user status
   * @param tenantClient - Tenant Prisma client
   * @param id - User ID
   * @param statusDto - Status change data
   * @param changedBy - ID of user making the change
   */
  async changeStatus(
    tenantClient: PrismaClient,
    id: string,
    statusDto: ChangeUserStatusDto,
    changedBy: string,
  ) {
    if (!tenantClient) {
      throw new BadRequestException("Tenant client is required");
    }

    const user = await tenantClient.user.findUnique({
      where: { id },
    });

    if (!user) {
      throw new NotFoundException("User not found");
    }

    // Prevent self-suspension/deactivation
    if (id === changedBy && statusDto.status !== UserStatus.ACTIVE) {
      throw new BadRequestException("You cannot change your own status");
    }

    const updatedUser = await tenantClient.user.update({
      where: { id },
      data: {
        status: statusDto.status,
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        status: true,
        updatedAt: true,
      },
    });

    this.logger.log(
      `User status changed: ${updatedUser.email} to ${statusDto.status} by user ${changedBy}`,
    );
    return updatedUser;
  }

  /**
   * Reset user password (admin only)
   * @param tenantClient - Tenant Prisma client
   * @param id - User ID
   * @param passwordDto - New password data
   * @param resetBy - ID of user resetting the password
   */
  async resetPassword(
    tenantClient: PrismaClient,
    id: string,
    passwordDto: ResetPasswordDto,
    resetBy: string,
  ) {
    if (!tenantClient) {
      throw new BadRequestException("Tenant client is required");
    }

    const user = await tenantClient.user.findUnique({
      where: { id },
    });

    if (!user) {
      throw new NotFoundException("User not found");
    }

    const hashedPassword = await bcrypt.hash(passwordDto.newPassword, 10);

    await tenantClient.user.update({
      where: { id },
      data: {
        password: hashedPassword,
        passwordChangedAt: new Date(),
      },
    });

    this.logger.log(
      `Password reset for user: ${user.email} by user ${resetBy}`,
    );
    return { message: "Password reset successfully" };
  }

  /**
   * Change user role
   * @param tenantClient - Tenant Prisma client
   * @param id - User ID
   * @param roleDto - New role data
   * @param changedBy - ID of user making the change
   */
  async changeRole(
    tenantClient: PrismaClient,
    id: string,
    roleDto: ChangeUserRoleDto,
    changedBy: string,
  ) {
    if (!tenantClient) {
      throw new BadRequestException("Tenant client is required");
    }

    const user = await tenantClient.user.findUnique({
      where: { id },
    });

    if (!user) {
      throw new NotFoundException("User not found");
    }

    // Prevent changing own role
    if (id === changedBy) {
      throw new BadRequestException("You cannot change your own role");
    }

    const updatedUser = await tenantClient.user.update({
      where: { id },
      data: {
        role: roleDto.role,
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        updatedAt: true,
      },
    });

    this.logger.log(
      `User role changed: ${updatedUser.email} to ${roleDto.role} by user ${changedBy}`,
    );
    return updatedUser;
  }

  /**
   * Get user permissions (role + direct permissions)
   * @param tenantClient - Tenant Prisma client
   * @param id - User ID
   */
  async getUserPermissions(tenantClient: PrismaClient, id: string) {
    if (!tenantClient) {
      throw new BadRequestException("Tenant client is required");
    }

    const user = await tenantClient.user.findUnique({
      where: { id },
    });

    if (!user) {
      throw new NotFoundException("User not found");
    }

    const permissions =
      await this.permissionsService.getUserEffectivePermissions(
        tenantClient,
        id,
      );

    return {
      userId: id,
      role: user.role,
      permissions,
    };
  }

  /**
   * Check if user has permission
   * @param tenantClient - Tenant Prisma client
   * @param userId - User ID
   * @param permissionName - Permission name to check
   */
  async hasPermission(
    tenantClient: PrismaClient,
    userId: string,
    permissionName: string,
  ): Promise<boolean> {
    return this.permissionsService.hasPermission(
      tenantClient,
      userId,
      permissionName,
    );
  }
}
