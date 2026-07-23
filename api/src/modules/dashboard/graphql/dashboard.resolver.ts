import { Resolver, Query } from '@nestjs/graphql';
import { UseGuards } from '@nestjs/common';
import { DashboardService } from '../services/dashboard.service';
import { DashboardMetrics } from '../entities/dashboard.entity';
import { GqlAuthGuard } from '../../../infrastructure/graphql/guards/gql-auth.guard';
import { RolesGuard } from '../../../infrastructure/graphql/guards/roles.guard';
import { Roles } from '../../../infrastructure/graphql/decorators/roles.decorator';

@Resolver(() => DashboardMetrics)
@UseGuards(GqlAuthGuard)
export class DashboardResolver {
  constructor(private readonly dashboardService: DashboardService) {}

  @Query(() => DashboardMetrics, { name: 'dashboardMetrics' })
  @UseGuards(RolesGuard)
  @Roles('ADMIN', 'TECHNICIAN')
  getMetrics() {
    return this.dashboardService.getMetrics();
  }
}
