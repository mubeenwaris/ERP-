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
    });

    if (!user) return [];

    const permissions = new Set<string>();

    // 1. Standard Role Permissions
    const rolePermissions = await prisma.rolePermission.findMany({
      where: { role: user.role },
      include: { permission: true },
    });
    rolePermissions.forEach((rp) =>
      permissions.add(`${rp.permission.module}:${rp.permission.action}`),
    );

    return Array.from(permissions);
  }
}
