import {
  Injectable,
  NotFoundException,
  Logger,
  ConflictException,
} from "@nestjs/common";
import { PrismaClient, UserRole } from "@prisma/client";
import {
  PERMISSIONS,
  getAllPermissionNames,
  getPermissionsByModule,
} from "./permission.definitions";
import { DEFAULT_ROLE_PERMISSIONS } from "./role-permissions.default";
import { CreateCustomRoleDto } from "../dto/create-custom-role.dto";
import { UpdateCustomRoleDto } from "../dto/update-custom-role.dto";

/**
 * Service for managing permissions and role-permission mappings
 */
@Injectable()
export class PermissionsService {
  private readonly logger = new Logger(PermissionsService.name);

  /**
   * Get all permissions grouped by module
   */
  async getAllPermissions(tenantClient: PrismaClient) {
    const permissions = await tenantClient.permission.findMany({
      orderBy: [{ module: "asc" }, { name: "asc" }],
    });

    // Group by module
    const grouped = getPermissionsByModule();
    const result: Record<string, any[]> = {};

    for (const [module, permissionNames] of Object.entries(grouped)) {
      result[module] = permissions
        .filter((p) => p.module === module)
        .map((p) => ({
          id: p.id,
          name: p.name,
          description: p.description,
          module: p.module,
          action: p.action,
        }));
    }

    return result;
  }

  /**
   * Get permissions for a specific role
   */
  async getRolePermissions(
    tenantClient: PrismaClient,
    role: UserRole,
  ): Promise<Array<{ id: string; name: string; description: string | null }>> {
    const rolePermissions = await tenantClient.rolePermission.findMany({
      where: { role },
      include: {
        permission: true,
      },
    });

    return rolePermissions.map((rp) => ({
      id: rp.permission.id,
      name: rp.permission.name,
      description: rp.permission.description,
    }));
  }

  /**
   * Update permissions for a role
   */
  async updateRolePermissions(
    tenantClient: PrismaClient,
    role: UserRole,
    permissionIds: string[],
    updatedBy: string,
  ): Promise<void> {
    this.logger.log(`Updating permissions for role: ${role}`);

    // Verify all permission IDs exist
    const permissions = await tenantClient.permission.findMany({
      where: {
        id: {
          in: permissionIds,
        },
      },
    });

    if (permissions.length !== permissionIds.length) {
      throw new NotFoundException("One or more permission IDs not found");
    }

    // Get current role permissions
    const currentRolePermissions = await tenantClient.rolePermission.findMany({
      where: { role },
    });

    const currentPermissionIds = currentRolePermissions.map(
      (rp) => rp.permissionId,
    );
    const newPermissionIds = permissionIds.filter(
      (id) => !currentPermissionIds.includes(id),
    );
    const removedPermissionIds = currentPermissionIds.filter(
      (id) => !permissionIds.includes(id),
    );

    // Remove permissions that are no longer assigned
    if (removedPermissionIds.length > 0) {
      await tenantClient.rolePermission.deleteMany({
        where: {
          role,
          permissionId: {
            in: removedPermissionIds,
          },
        },
      });
      this.logger.log(
        `Removed ${removedPermissionIds.length} permissions from role ${role}`,
      );
    }

    // Add new permissions
    if (newPermissionIds.length > 0) {
      await tenantClient.rolePermission.createMany({
        data: newPermissionIds.map((permissionId) => ({
          role,
          permissionId,
        })),
        skipDuplicates: true,
      });
      this.logger.log(
        `Added ${newPermissionIds.length} permissions to role ${role}`,
      );
    }

    this.logger.log(`✅ Updated permissions for role: ${role}`);
  }

  /**
   * Get user's effective permissions (role permissions + direct user permissions)
   */
  async getUserEffectivePermissions(
    tenantClient: PrismaClient,
    userId: string,
  ): Promise<string[]> {
    // Get user
    const user = await tenantClient.user.findUnique({
      where: { id: userId },
      select: { role: true },
    });

    if (!user) {
      throw new NotFoundException("User not found");
    }

    // Get role permissions
    const rolePermissions = await tenantClient.rolePermission.findMany({
      where: { role: user.role },
      include: {
        permission: true,
      },
    });

    // Get direct user permissions
    const userPermissions = await tenantClient.userPermission.findMany({
      where: { userId },
      include: {
        permission: true,
      },
    });

    // Combine and deduplicate
    const allPermissions = new Set<string>();

    rolePermissions.forEach((rp) => {
      allPermissions.add(rp.permission.name);
    });

    userPermissions.forEach((up) => {
      allPermissions.add(up.permission.name);
    });

    return Array.from(allPermissions);
  }

  /**
   * Check if user has a specific permission
   */
  async hasPermission(
    tenantClient: PrismaClient,
    userId: string,
    permissionName: string,
  ): Promise<boolean> {
    const userPermissions = await this.getUserEffectivePermissions(
      tenantClient,
      userId,
    );
    return userPermissions.includes(permissionName);
  }

  /**
   * Get all modules that have permissions
   */
  async getModules(tenantClient: PrismaClient): Promise<string[]> {
    const modules = await tenantClient.permission.findMany({
      select: {
        module: true,
      },
      distinct: ["module"],
      orderBy: {
        module: "asc",
      },
    });

    return modules.map((m) => m.module);
  }

  /**
   * Create a custom role
   */
  async createCustomRole(
    tenantClient: PrismaClient,
    createDto: CreateCustomRoleDto,
    createdBy: string,
  ) {
    // Check if role name already exists
    const existing = await tenantClient.customRole.findUnique({
      where: { name: createDto.name },
    });

    if (existing) {
      throw new ConflictException(
        `Custom role with name "${createDto.name}" already exists`,
      );
    }

    // Verify all permission IDs exist
    const permissions = await tenantClient.permission.findMany({
      where: {
        id: {
          in: createDto.permissionIds,
        },
      },
    });

    if (permissions.length !== createDto.permissionIds.length) {
      throw new NotFoundException("One or more permission IDs not found");
    }

    // Create custom role with permissions
    const customRole = await tenantClient.customRole.create({
      data: {
        name: createDto.name,
        description: createDto.description,
        createdBy,
        rolePermissions: {
          create: createDto.permissionIds.map((permissionId) => ({
            permissionId,
          })),
        },
      },
      include: {
        rolePermissions: {
          include: {
            permission: true,
          },
        },
      },
    });

    this.logger.log(
      `Created custom role: ${customRole.name} with ${createDto.permissionIds.length} permissions`,
    );
    return customRole;
  }

  /**
   * Get all custom roles
   */
  async getAllCustomRoles(tenantClient: PrismaClient) {
    return tenantClient.customRole.findMany({
      where: {
        isActive: true,
      },
      include: {
        rolePermissions: {
          include: {
            permission: true,
          },
        },
        createdByUser: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
    });
  }

  /**
   * Get a custom role by ID
   */
  async getCustomRoleById(tenantClient: PrismaClient, id: string) {
    const customRole = await tenantClient.customRole.findUnique({
      where: { id },
      include: {
        rolePermissions: {
          include: {
            permission: true,
          },
        },
        createdByUser: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    });

    if (!customRole) {
      throw new NotFoundException("Custom role not found");
    }

    return customRole;
  }

  /**
   * Update a custom role
   */
  async updateCustomRole(
    tenantClient: PrismaClient,
    id: string,
    updateDto: UpdateCustomRoleDto,
    updatedBy: string,
  ) {
    const customRole = await tenantClient.customRole.findUnique({
      where: { id },
    });

    if (!customRole) {
      throw new NotFoundException("Custom role not found");
    }

    // Check if name is being changed and if new name already exists
    if (updateDto.name && updateDto.name !== customRole.name) {
      const existing = await tenantClient.customRole.findUnique({
        where: { name: updateDto.name },
      });

      if (existing) {
        throw new ConflictException(
          `Custom role with name "${updateDto.name}" already exists`,
        );
      }
    }

    // If permissionIds are provided, update them
    if (updateDto.permissionIds) {
      // Verify all permission IDs exist
      const permissions = await tenantClient.permission.findMany({
        where: {
          id: {
            in: updateDto.permissionIds,
          },
        },
      });

      if (permissions.length !== updateDto.permissionIds.length) {
        throw new NotFoundException("One or more permission IDs not found");
      }

      // Delete existing permissions
      await tenantClient.customRolePermission.deleteMany({
        where: { customRoleId: id },
      });

      // Create new permissions
      await tenantClient.customRolePermission.createMany({
        data: updateDto.permissionIds.map((permissionId) => ({
          customRoleId: id,
          permissionId,
        })),
      });
    }

    // Update role details
    const updated = await tenantClient.customRole.update({
      where: { id },
      data: {
        name: updateDto.name,
        description: updateDto.description,
        isActive: updateDto.isActive,
      },
      include: {
        rolePermissions: {
          include: {
            permission: true,
          },
        },
      },
    });

    this.logger.log(`Updated custom role: ${updated.name}`);
    return updated;
  }

  /**
   * Delete a custom role (soft delete by setting isActive to false)
   */
  async deleteCustomRole(tenantClient: PrismaClient, id: string) {
    const customRole = await tenantClient.customRole.findUnique({
      where: { id },
    });

    if (!customRole) {
      throw new NotFoundException("Custom role not found");
    }

    // Soft delete
    await tenantClient.customRole.update({
      where: { id },
      data: { isActive: false },
    });

    this.logger.log(`Deleted custom role: ${customRole.name}`);
    return { message: "Custom role deleted successfully" };
  }

  /**
   * Get permissions for a custom role
   */
  async getCustomRolePermissions(
    tenantClient: PrismaClient,
    customRoleId: string,
  ): Promise<Array<{ id: string; name: string; description: string | null }>> {
    const customRole = await tenantClient.customRole.findUnique({
      where: { id: customRoleId },
      include: {
        rolePermissions: {
          include: {
            permission: true,
          },
        },
      },
    });

    if (!customRole) {
      throw new NotFoundException("Custom role not found");
    }

    return customRole.rolePermissions.map((rp) => ({
      id: rp.permission.id,
      name: rp.permission.name,
      description: rp.permission.description,
    }));
  }
}
