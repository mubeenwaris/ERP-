import { createParamDecorator, ExecutionContext, BadRequestException } from '@nestjs/common';
import { TenantRequest } from '../middleware/tenant-context.middleware';
import { PrismaClient } from '@prisma/client';

/**
 * Decorator to inject tenant Prisma client into controller methods
 * 
 * Usage:
 * ```typescript
 * @Get()
 * async getProducts(@TenantClient() tenantClient: PrismaClient) {
 *   return tenantClient.product.findMany();
 * }
 * ```
 * 
 * Or with tenant ID:
 * ```typescript
 * @Get()
 * async getProducts(
 *   @TenantClient() tenantClient: PrismaClient,
 *   @TenantId() tenantId: string
 * ) {
 *   // Use tenantClient and tenantId
 * }
 * ```
 */
export const TenantClient = createParamDecorator(
  (data: unknown, ctx: ExecutionContext): PrismaClient => {
    const request = ctx.switchToHttp().getRequest<TenantRequest>();
    
    if (!request.tenantClient) {
      throw new BadRequestException('Tenant client not available. Ensure TenantContextMiddleware is applied and tenant ID is provided.');
    }

    return request.tenantClient;
  },
);

/**
 * Decorator to inject tenant ID into controller methods
 * 
 * Usage:
 * ```typescript
 * @Get()
 * async getProducts(@TenantId() tenantId: string) {
 *   // Use tenantId
 * }
 * ```
 */
export const TenantId = createParamDecorator(
  (data: unknown, ctx: ExecutionContext): string => {
    const request = ctx.switchToHttp().getRequest<TenantRequest>();
    
    if (!request.tenantId) {
      throw new BadRequestException('Tenant ID not available. Ensure TenantContextMiddleware is applied and tenant ID is provided.');
    }

    return request.tenantId;
  },
);

/**
 * Decorator to inject both tenant client and tenant ID
 * 
 * Usage:
 * ```typescript
 * @Get()
 * async getProducts(@TenantContext() context: { client: PrismaClient, tenantId: string }) {
 *   return context.client.product.findMany();
 * }
 * ```
 */
export const TenantContext = createParamDecorator(
  (data: unknown, ctx: ExecutionContext): { client: PrismaClient; tenantId: string } => {
    const request = ctx.switchToHttp().getRequest<TenantRequest>();
    
    if (!request.tenantClient || !request.tenantId) {
      throw new BadRequestException('Tenant context not available. Ensure TenantContextMiddleware is applied and tenant ID is provided.');
    }

    return {
      client: request.tenantClient,
      tenantId: request.tenantId,
    };
  },
);

