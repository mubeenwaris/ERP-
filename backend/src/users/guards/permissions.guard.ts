import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { PERMISSIONS_KEY } from '../decorators/permissions.decorator';
import { PermissionsService } from '../permissions/permissions.service';
import { TenantRequest } from '../../common/middleware/tenant-context.middleware';
import { PrismaClient } from '@prisma/client';

@Injectable()
export class PermissionsGuard implements CanActivate {
  constructor(
    private reflector: Reflector,
    private permissionsService: PermissionsService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const requiredPermissions = this.reflector.getAllAndOverride<string[]>(
      PERMISSIONS_KEY,
      [context.getHandler(), context.getClass()],
    );

    if (!requiredPermissions || requiredPermissions.length === 0) {
      // No permissions specified, allow access
      return true;
    }

    const request = context.switchToHttp().getRequest<TenantRequest>();
    const user = request.user;
    const tenantClient: PrismaClient | undefined = request.tenantClient;

    if (!user) {
      throw new ForbiddenException('User not authenticated');
    }

    if (!tenantClient) {
      throw new ForbiddenException('Tenant client not available');
    }

    // Get user's role
    const userRecord = await tenantClient.user.findUnique({
      where: { id: user.id },
      select: { role: true },
    });

    // ADMIN users have all permissions - bypass permission check
    if (userRecord?.role === 'ADMIN') {
      return true;
    }

    // Get user's effective permissions (role + direct permissions)
    const userPermissions =
      await this.permissionsService.getUserEffectivePermissions(
        tenantClient,
        user.id,
      );

    // Check if user has at least one of the required permissions
    const hasPermission = requiredPermissions.some((permission) =>
      userPermissions.includes(permission),
    );

    if (!hasPermission) {
      throw new ForbiddenException(
        `Access denied. Required permissions: ${requiredPermissions.join(', ')}`,
      );
    }

    return true;
  }
}

