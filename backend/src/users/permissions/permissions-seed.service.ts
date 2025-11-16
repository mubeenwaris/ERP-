import { Injectable, Logger } from '@nestjs/common';
import { PrismaClient, UserRole } from '@prisma/client';
import { PERMISSIONS, getAllPermissionNames } from './permission.definitions';
import { DEFAULT_ROLE_PERMISSIONS } from './role-permissions.default';

/**
 * Service for seeding permissions and role-permission mappings
 * into tenant databases
 */
@Injectable()
export class PermissionsSeedService {
  private readonly logger = new Logger(PermissionsSeedService.name);

  /**
   * Seed all permissions and role-permission mappings
   * @param tenantClient - Prisma client connected to tenant database
   */
  async seedPermissions(tenantClient: PrismaClient): Promise<void> {
    this.logger.log('Starting permissions seed process...');

    try {
      // Step 1: Seed all permissions
      await this.seedAllPermissions(tenantClient);

      // Step 2: Assign default permissions to roles
      await this.assignDefaultRolePermissions(tenantClient);

      this.logger.log('✅ Permissions seed completed successfully');
    } catch (error: any) {
      this.logger.error(`❌ Permissions seed failed: ${error.message}`);
      throw new Error(`Failed to seed permissions: ${error.message}`);
    }
  }

  /**
   * Seed all permissions from definitions
   */
  private async seedAllPermissions(tenantClient: PrismaClient): Promise<void> {
    this.logger.log('Seeding permissions...');

    const permissionNames = getAllPermissionNames();
    let createdCount = 0;
    let updatedCount = 0;

    for (const permissionName of permissionNames) {
      const permissionDef = PERMISSIONS[permissionName];

      const existing = await tenantClient.permission.findUnique({
        where: { name: permissionName },
      });

      if (existing) {
        // Update if exists (in case description changed)
        await tenantClient.permission.update({
          where: { name: permissionName },
          data: {
            description: permissionDef.description,
            module: permissionDef.module,
            action: permissionDef.action,
          },
        });
        updatedCount++;
      } else {
        // Create if doesn't exist
        await tenantClient.permission.create({
          data: {
            name: permissionName,
            description: permissionDef.description,
            module: permissionDef.module,
            action: permissionDef.action,
          },
        });
        createdCount++;
      }
    }

    this.logger.log(
      `✅ Seeded permissions: ${createdCount} created, ${updatedCount} updated`,
    );
  }

  /**
   * Assign default permissions to roles
   */
  private async assignDefaultRolePermissions(
    tenantClient: PrismaClient,
  ): Promise<void> {
    this.logger.log('Assigning default role permissions...');

    // Get all permissions from database
    const allPermissions = await tenantClient.permission.findMany();
    const permissionMap = new Map(
      allPermissions.map((p) => [p.name, p.id]),
    );

    let totalAssigned = 0;

    // Assign permissions for each role
    for (const [role, permissionNames] of Object.entries(
      DEFAULT_ROLE_PERMISSIONS,
    )) {
      const roleEnum = role as UserRole;
      let roleAssigned = 0;

      for (const permissionName of permissionNames) {
        const permissionId = permissionMap.get(permissionName);

        if (!permissionId) {
          this.logger.warn(
            `Permission not found: ${permissionName}, skipping...`,
          );
          continue;
        }

        // Check if already assigned
        const existing = await tenantClient.rolePermission.findFirst({
          where: {
            role: roleEnum,
            permissionId: permissionId,
          },
        });

        if (!existing) {
          await tenantClient.rolePermission.create({
            data: {
              role: roleEnum,
              permissionId: permissionId,
            },
          });
          roleAssigned++;
        }
      }

      this.logger.log(
        `✅ Assigned ${roleAssigned} permissions to role: ${role}`,
      );
      totalAssigned += roleAssigned;
    }

    this.logger.log(`✅ Total role permissions assigned: ${totalAssigned}`);
  }

  /**
   * Ensure ADMIN role has all permissions
   * This is a safety method to ensure ADMIN always has full access
   */
  async ensureAdminHasAllPermissions(
    tenantClient: PrismaClient,
  ): Promise<void> {
    this.logger.log('Ensuring ADMIN role has all permissions...');

    const allPermissions = await tenantClient.permission.findMany();
    let assignedCount = 0;

    for (const permission of allPermissions) {
      const existing = await tenantClient.rolePermission.findFirst({
        where: {
          role: UserRole.ADMIN,
          permissionId: permission.id,
        },
      });

      if (!existing) {
        await tenantClient.rolePermission.create({
          data: {
            role: UserRole.ADMIN,
            permissionId: permission.id,
          },
        });
        assignedCount++;
      }
    }

    if (assignedCount > 0) {
      this.logger.log(
        `✅ Assigned ${assignedCount} additional permissions to ADMIN`,
      );
    } else {
      this.logger.log('✅ ADMIN already has all permissions');
    }
  }
}

