import { Module } from '@nestjs/common';
import { DashboardResolver } from './graphql/dashboard.resolver';
import { DashboardService } from './services/dashboard.service';

@Module({
  providers: [DashboardResolver, DashboardService],
})
export class DashboardModule {}
