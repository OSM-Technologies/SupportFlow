import { Module } from '@nestjs/common';
import { UsersResolver } from './graphql/users.resolver';
import { UsersService } from './services/users.service';
import { UsersLoader } from './loaders/users.loader';
import { AvatarController } from './controllers/avatar.controller';

@Module({
  controllers: [AvatarController],
  providers: [UsersResolver, UsersService, UsersLoader],
  exports: [UsersService, UsersLoader],
})
export class UsersModule {}
