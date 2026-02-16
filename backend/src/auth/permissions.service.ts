import { Injectable } from "@nestjs/common";
import { MultiTenantPrismaService } from "../prisma/multi-tenant-prisma.service";

@Injectable()
export class PermissionsService {
  constructor(private multiTenantPrisma: MultiTenantPrismaService) {}

  async getUserPermissions(
    tenantId: string,
    userId: string,
  ): Promise<string[]> {
    const prisma = await this.multiTenantPrisma.getTenantClient(tenantId);

    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: {
        userPermissions: { include: { permission: true } },
        customRole: {
          include: {
            rolePermissions: { include: { permission: true } },
          },
        },
      },
    });

    if (!user) return [];

    const permissions = new Set<string>();

    // 1. Standard Role Permissions (if no custom role)
    if (!user.customRoleId) {
      const rolePermissions = await prisma.rolePermission.findMany({
        where: { role: user.role },
        include: { permission: true },
      });
      rolePermissions.forEach((rp) =>
        permissions.add(`${rp.permission.module}:${rp.permission.action}`),
      );
    } else if (user.customRole) {
      // 2. Custom Role Permissions
      user.customRole.rolePermissions.forEach((rp) =>
        permissions.add(`${rp.permission.module}:${rp.permission.action}`),
      );
    }

    // 3. User Specific Overrides (Additive)
    user.userPermissions.forEach((up) =>
      permissions.add(`${up.permission.module}:${up.permission.action}`),
    );

    return Array.from(permissions);
  }
}
