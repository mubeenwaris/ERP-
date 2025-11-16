import { Module } from '@nestjs/common';
import { UsersService } from './users.service';
import { UsersController } from './users.controller';
import { PermissionsSeedService } from './permissions/permissions-seed.service';
import { PermissionsService } from './permissions/permissions.service';
import { PermissionsController } from './permissions/permissions.controller';
import { RolesGuard } from './guards/roles.guard';
import { PermissionsGuard } from './guards/permissions.guard';

@Module({
  providers: [
    UsersService,
    PermissionsSeedService,
    PermissionsService,
    RolesGuard,
    PermissionsGuard,
  ],
  controllers: [UsersController, PermissionsController],
  exports: [
    UsersService,
    PermissionsSeedService,
    PermissionsService,
    RolesGuard,
    PermissionsGuard,
  ],
})
export class UsersModule {}
