import { Injectable, Logger, OnModuleDestroy, BadRequestException, NotFoundException } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';
import { MasterPrismaService } from '../master-prisma/master-prisma.service';
import { EncryptionService } from './encryption.service';
import { TenantResolverService } from '../common/services/tenant-resolver.service';

/**
 * Service for managing dynamic Prisma client connections per tenant
 * Caches Prisma clients to avoid reconnection overhead
 * Automatically handles connection pooling and cleanup
 */
@Injectable()
export class MultiTenantPrismaService implements OnModuleDestroy {
  private readonly logger = new Logger(MultiTenantPrismaService.name);
  
  // Cache of Prisma clients per tenant ID
  private readonly tenantClients = new Map<string, PrismaClient>();
  
  // Track tenant status to handle suspensions
  private readonly tenantStatusCache = new Map<string, { isActive: boolean; isSuspended: boolean }>();

  constructor(
    private readonly masterPrisma: MasterPrismaService,
    private readonly encryptionService: EncryptionService,
    private readonly tenantResolver: TenantResolverService,
  ) {}

  /**
   * Get Prisma client for a specific tenant
   * @param tenantId - The tenant ID
   * @param forceRefresh - Force refresh the connection (default: false)
   * @returns PrismaClient instance for the tenant
   */
  async getTenantClient(tenantId: string, forceRefresh: boolean = false): Promise<PrismaClient> {
    // Validate tenant ID
    if (!tenantId || typeof tenantId !== 'string') {
      throw new BadRequestException('Invalid tenant ID');
    }

    const canonicalTenantId = await this.tenantResolver.resolveToId(tenantId);

    if (!canonicalTenantId) {
      throw new NotFoundException(`Tenant not found: ${tenantId}`);
    }

    const cacheKey = canonicalTenantId;

    // Check cache first (unless forcing refresh)
    if (!forceRefresh && this.tenantClients.has(cacheKey)) {
      const cachedClient = this.tenantClients.get(cacheKey)!;
      
      // Verify tenant is still active
      const status = await this.getTenantStatus(cacheKey);
      if (!status.isActive || status.isSuspended) {
        this.logger.warn(`Tenant ${cacheKey} is inactive or suspended, disconnecting...`);
        await this.disconnectTenant(cacheKey);
        throw new NotFoundException('Tenant is inactive or suspended');
      }

      return cachedClient;
    }

    // Get tenant from master database
    const tenant = await this.masterPrisma.tenant.findUnique({
      where: { id: cacheKey },
      select: {
        id: true,
        databaseUrl: true,
        isActive: true,
        isSuspended: true,
      },
    });

    if (!tenant) {
      throw new NotFoundException(`Tenant not found: ${tenantId}`);
    }

    // Check if tenant is active
    if (!tenant.isActive || tenant.isSuspended) {
      throw new NotFoundException('Tenant is inactive or suspended');
    }

    // Update status cache
    this.tenantStatusCache.set(cacheKey, {
      isActive: tenant.isActive,
      isSuspended: tenant.isSuspended,
    });

    // Disconnect existing client if forcing refresh
    if (forceRefresh && this.tenantClients.has(cacheKey)) {
      await this.disconnectTenant(cacheKey);
    }

    // Decrypt database URL
    let databaseUrl: string;
    try {
      databaseUrl = this.encryptionService.decrypt(tenant.databaseUrl);
    } catch (error) {
      this.logger.error(
        `Failed to decrypt database URL for tenant ${cacheKey}: ${error.message}`,
      );
      // If decryption fails, assume it's plaintext (backward compatibility)
      databaseUrl = tenant.databaseUrl;
    }

    // Validate database URL format
    if (!databaseUrl || !databaseUrl.startsWith('postgresql://')) {
      throw new BadRequestException('Invalid database connection string format');
    }

    // Create new Prisma client for this tenant
    const client = new PrismaClient({
      datasources: {
        db: {
          url: databaseUrl,
        },
      },
      log: process.env.NODE_ENV === 'development' 
        ? ['query', 'error', 'warn'] 
        : ['error'],
    });

    // Test connection
    try {
      await client.$connect();
      this.logger.log(
        `✅ Connected to tenant database: ${cacheKey}${tenantId !== cacheKey ? ` (resolved from ${tenantId})` : ''}`,
      );
    } catch (error) {
      this.logger.error(
        `❌ Failed to connect to tenant database ${cacheKey}: ${error.message}`,
      );
      await client.$disconnect().catch(() => {});
      throw new BadRequestException(`Failed to connect to tenant database: ${error.message}`);
    }

    // Cache the client
    this.tenantClients.set(cacheKey, client);

    return client;
  }

  /**
   * Disconnect a specific tenant's Prisma client
   * @param tenantId - The tenant ID
   */
  async disconnectTenant(tenantId: string): Promise<void> {
    let cacheKey = tenantId;
    let client = this.tenantClients.get(cacheKey);

    if (!client) {
      const resolvedTenantId = await this.tenantResolver.resolveToId(tenantId);
      if (resolvedTenantId) {
        cacheKey = resolvedTenantId;
        client = this.tenantClients.get(cacheKey);
      }
    }

    if (!client) {
      return;
    }

    try {
      await client.$disconnect();
      this.logger.log(
        `Disconnected tenant: ${cacheKey}${tenantId !== cacheKey ? ` (resolved from ${tenantId})` : ''}`,
      );
    } catch (error: any) {
      this.logger.error(
        `Error disconnecting tenant ${cacheKey}: ${error.message}`,
      );
    } finally {
      this.tenantClients.delete(cacheKey);
      this.tenantStatusCache.delete(cacheKey);
    }
  }

  /**
   * Disconnect all tenant clients
   */
  async disconnectAll(): Promise<void> {
    this.logger.log('Disconnecting all tenant clients...');
    const disconnectPromises = Array.from(this.tenantClients.keys()).map(tenantId =>
      this.disconnectTenant(tenantId)
    );
    await Promise.all(disconnectPromises);
    this.logger.log('All tenant clients disconnected');
  }

  /**
   * Get tenant status (with caching)
   * @param tenantId - The tenant ID
   * @returns Tenant status
   */
  private async getTenantStatus(tenantId: string): Promise<{ isActive: boolean; isSuspended: boolean }> {
    // Check cache first
    if (this.tenantStatusCache.has(tenantId)) {
      return this.tenantStatusCache.get(tenantId)!;
    }

    // Fetch from database
    const tenant = await this.masterPrisma.tenant.findUnique({
      where: { id: tenantId },
      select: {
        isActive: true,
        isSuspended: true,
      },
    });

    if (!tenant) {
      throw new NotFoundException(`Tenant not found: ${tenantId}`);
    }

    const status = {
      isActive: tenant.isActive,
      isSuspended: tenant.isSuspended,
    };

    // Update cache
    this.tenantStatusCache.set(tenantId, status);

    return status;
  }

  /**
   * Refresh tenant status cache
   * Call this when tenant status changes (e.g., suspension)
   * @param tenantId - The tenant ID
   */
  async refreshTenantStatus(tenantId: string): Promise<void> {
    const canonicalTenantId = await this.tenantResolver.resolveToId(tenantId);

    if (!canonicalTenantId) {
      return;
    }

    this.tenantStatusCache.delete(canonicalTenantId);
    
    // If tenant is suspended/inactive, disconnect
    const status = await this.getTenantStatus(canonicalTenantId);
    if (!status.isActive || status.isSuspended) {
      await this.disconnectTenant(canonicalTenantId);
    }
  }

  /**
   * Get list of connected tenant IDs
   * @returns Array of tenant IDs
   */
  getConnectedTenants(): string[] {
    return Array.from(this.tenantClients.keys());
  }

  /**
   * Check if a tenant is connected
   * @param tenantId - The tenant ID
   * @returns True if connected
   */
  isTenantConnected(tenantId: string): boolean {
    return this.tenantClients.has(tenantId);
  }

  /**
   * Cleanup on module destroy
   */
  async onModuleDestroy() {
    await this.disconnectAll();
  }
}

