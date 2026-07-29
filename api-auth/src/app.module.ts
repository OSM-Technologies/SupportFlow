import { Module } from '@nestjs/common';
import { ConfigModule } from './infrastructure/config/config.module';
import { PrismaModule } from './infrastructure/prisma/prisma.module';
import { GraphQLModule } from './infrastructure/graphql/graphql.module';
import { AuthModule } from './modules/auth/auth.module';
import { PermissionsModule } from './modules/permissions/permissions.module';
import { UsersModule } from './modules/users/users.module';
import { RedisModule } from './modules/redis/redis.module';

@Module({
  imports: [
    ConfigModule,
    PrismaModule,
    GraphQLModule,
    RedisModule,
    PermissionsModule,
    AuthModule,
    UsersModule,
  ],
})
export class AuthAppModule {}
