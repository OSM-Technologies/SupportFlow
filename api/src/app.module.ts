import { Module } from '@nestjs/common';
import { ScheduleModule } from '@nestjs/schedule';
import { ConfigModule } from './infrastructure/config/config.module';
import { PrismaModule } from './infrastructure/prisma/prisma.module';
import { GraphQLModule } from './infrastructure/graphql/graphql.module';
import { StorageModule } from './infrastructure/storage/storage.module';
import { PermissionsModule } from './modules/permissions/permissions.module';
import { CatalogsModule } from './modules/catalogs/catalogs.module';
import { SettingsModule } from './modules/settings/settings.module';
import { NotificationsModule } from './modules/notifications/notifications.module';
import { AuditModule } from './modules/audit/audit.module';
import { FeedbackModule } from './modules/feedback/feedback.module';
import { AuthModule } from './modules/auth/auth.module';
import { UsersModule } from './modules/users/users.module';
import { IncidentsModule } from './modules/incidents/incidents.module';
import { DashboardModule } from './modules/dashboard/dashboard.module';
import { ReportsModule } from './modules/reports/reports.module';
import { ProjectsModule } from './modules/projects/projects.module';

@Module({
  imports: [
    ScheduleModule.forRoot(),
    ConfigModule,
    PrismaModule,
    GraphQLModule,
    StorageModule,
    PermissionsModule,
    CatalogsModule,
    SettingsModule,
    NotificationsModule,
    AuditModule,
    FeedbackModule,
    AuthModule,
    UsersModule,
    IncidentsModule,
    DashboardModule,
    ReportsModule,
    ProjectsModule,
  ],
})
export class AppModule {}
