import { Global, Module } from '@nestjs/common';
import { MasterPrismaService } from './master-prisma.service';
import { TenantResolverService } from '../common/services/tenant-resolver.service';
import { PasswordEncryptionService } from '../common/services/password-encryption.service';

@Global()
@Module({
  providers: [MasterPrismaService, TenantResolverService, PasswordEncryptionService],
  exports: [MasterPrismaService, TenantResolverService, PasswordEncryptionService],
})
export class MasterPrismaModule {}

