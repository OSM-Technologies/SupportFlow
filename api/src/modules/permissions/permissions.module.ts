import { Module } from '@nestjs/common';
import { PermissionsService } from './services/permissions.service';
import { PermissionsResolver } from './graphql/permissions.resolver';

@Module({
  providers: [PermissionsService, PermissionsResolver],
  exports: [PermissionsService],
})
export class PermissionsModule {}
