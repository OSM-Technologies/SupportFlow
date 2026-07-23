import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { ConfigModule } from './infrastructure/config/config.module';
import { PrismaModule } from './infrastructure/prisma/prisma.module';
import { GraphQLModule } from './infrastructure/graphql/graphql.module';

@Module({
  imports: [ConfigModule, PrismaModule, GraphQLModule],
})
export class AppModule {}
