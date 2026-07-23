import { Module } from '@nestjs/common';
import { UsersResolver } from './graphql/users.resolver';
import { UsersService } from './services/users.service';
import { UsersLoader } from './loaders/users.loader';

@Module({
  providers: [UsersResolver, UsersService, UsersLoader],
  exports: [UsersService, UsersLoader],
})
export class UsersModule {}
