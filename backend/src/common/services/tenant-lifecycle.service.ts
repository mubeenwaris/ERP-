import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { MasterPrismaService } from "../../master-prisma/master-prisma.service";

type TenantLifecycleState = {
  id: string;
  isActive: boolean;
  isSuspended: boolean;
  subscriptionEndDate: Date | null;
  cachedAt: number;
};

@Injectable()
export class TenantLifecycleService {
  private readonly cache = new Map<string, TenantLifecycleState>();
  private readonly cacheTtlMs = Number(process.env.TENANT_META_CACHE_TTL_MS || 30000);

  constructor(private readonly masterPrisma: MasterPrismaService) {}

  async validateOrThrow(tenantId: string): Promise<TenantLifecycleState> {
    const state = await this.getTenantState(tenantId);
    if (!state) {
      throw new NotFoundException("Tenant not found");
    }
    if (!state.isActive) {
      throw new ForbiddenException("TENANT_INACTIVE");
    }
    if (state.isSuspended) {
      throw new ForbiddenException("TENANT_SUSPENDED");
    }
    if (state.subscriptionEndDate && state.subscriptionEndDate.getTime() < Date.now()) {
      throw new ForbiddenException("TENANT_SUBSCRIPTION_EXPIRED");
    }
    return state;
  }

  invalidate(tenantId: string) {
    this.cache.delete(tenantId);
  }

  private async getTenantState(tenantId: string): Promise<TenantLifecycleState | null> {
    const cached = this.cache.get(tenantId);
    if (cached && Date.now() - cached.cachedAt < this.cacheTtlMs) {
      return cached;
    }

    const tenant = await this.masterPrisma.tenant.findUnique({
      where: { id: tenantId },
      select: {
        id: true,
        isActive: true,
        isSuspended: true,
        subscriptionEndDate: true,
      },
    });

    if (!tenant) {
      return null;
    }

    const state: TenantLifecycleState = {
      id: tenant.id,
      isActive: tenant.isActive,
      isSuspended: tenant.isSuspended,
      subscriptionEndDate: tenant.subscriptionEndDate,
      cachedAt: Date.now(),
    };
    this.cache.set(tenantId, state);
    return state;
  }
}
