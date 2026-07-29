import { Global, Module } from '@nestjs/common';
import { PermissionsService } from './services/permissions.service';
import { PermissionsResolver } from './graphql/permissions.resolver';
import { PermissionGuard } from '../../infrastructure/graphql/guards/permission.guard';

@Global()
@Module({
  providers: [PermissionsService, PermissionsResolver, PermissionGuard],
  exports: [PermissionsService, PermissionGuard],
})
export class PermissionsModule {}
