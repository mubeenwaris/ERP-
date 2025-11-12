import { Module } from '@nestjs/common';
import { TenantContextMiddleware } from './tenant-context.middleware';
import { MultiTenantPrismaModule } from '../../prisma/multi-tenant-prisma.module';
import { AuthModule } from '../../auth/auth.module';

/**
 * Module for tenant context middleware
 * Provides JWT service for token parsing via AuthModule
 */
@Module({
  imports: [
    MultiTenantPrismaModule,
    AuthModule, // Import AuthModule which exports JwtModule
  ],
  providers: [TenantContextMiddleware],
  exports: [TenantContextMiddleware],
})
export class TenantContextModule {}

