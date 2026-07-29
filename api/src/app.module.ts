import { Module } from '@nestjs/common';
import { PassportModule } from '@nestjs/passport';
import { ScheduleModule } from '@nestjs/schedule';
import { ConfigModule } from './infrastructure/config/config.module';
import { PrismaModule } from './infrastructure/prisma/prisma.module';
import { GraphQLModule } from './infrastructure/graphql/graphql.module';
import { StorageModule } from './infrastructure/storage/storage.module';
import { CatalogsModule } from './modules/catalogs/catalogs.module';
import { SettingsModule } from './modules/settings/settings.module';
import { NotificationsModule } from './modules/notifications/notifications.module';
import { AuditModule } from './modules/audit/audit.module';
import { FeedbackModule } from './modules/feedback/feedback.module';
import { IncidentsModule } from './modules/incidents/incidents.module';
import { DashboardModule } from './modules/dashboard/dashboard.module';
import { ReportsModule } from './modules/reports/reports.module';
import { ProjectsModule } from './modules/projects/projects.module';
import { RedisModule } from './modules/redis/redis.module';
import { AuthCacheModule } from './modules/auth-cache/auth-cache.module';
import { LocalJwtStrategy } from './strategies/local-jwt.strategy';

@Module({
  imports: [
    ScheduleModule.forRoot(),
    PassportModule.register({ defaultStrategy: 'jwt' }),
    ConfigModule,
    PrismaModule,
    GraphQLModule,
    StorageModule,
    AuthCacheModule,
    RedisModule,
    CatalogsModule,
    SettingsModule,
    NotificationsModule,
    AuditModule,
    FeedbackModule,
    IncidentsModule,
    DashboardModule,
    ReportsModule,
    ProjectsModule,
  ],
  providers: [LocalJwtStrategy],
})
export class AppModule {}
