import { Global, Module } from '@nestjs/common';
import { AuthCacheService } from './services/auth-cache.service';
import { UserCacheService } from './services/user-cache.service';
import { UsersLoader } from './loaders/users.loader';

@Global()
@Module({
  providers: [AuthCacheService, UserCacheService, UsersLoader],
  exports: [AuthCacheService, UserCacheService, UsersLoader],
})
export class AuthCacheModule {}
