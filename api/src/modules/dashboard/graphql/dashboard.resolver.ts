import { Resolver, Query } from '@nestjs/graphql';
import { UseGuards } from '@nestjs/common';
import { DashboardService } from '../services/dashboard.service';
import { DashboardMetrics, StatusCount } from '../entities/dashboard.entity';
import { GqlAuthGuard } from '../../../infrastructure/graphql/guards/gql-auth.guard';
import { RolesGuard } from '../../../infrastructure/graphql/guards/roles.guard';
import { Roles } from '../../../infrastructure/graphql/decorators/roles.decorator';
import { ObjectType, Field, Int, Float } from '@nestjs/graphql';

@ObjectType() class WorkloadStatusCount { @Field() statusId: string; @Field(() => Int) count: number; }
@ObjectType() class WorkloadItem { @Field() technicianId: string; @Field(() => [WorkloadStatusCount]) byStatus: WorkloadStatusCount[]; }
@ObjectType() class ResolutionByStatus { @Field() statusId: string; @Field(() => Float) avgDays: number; @Field(() => Int) count: number; }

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

  @Query(() => [WorkloadItem], { name: 'workloadBreakdown' })
  getWorkloadBreakdown() {
    return this.dashboardService.getWorkloadBreakdown();
  }

  @Query(() => [ResolutionByStatus], { name: 'resolutionByStatus' })
  getResolutionByStatus() {
    return this.dashboardService.getResolutionByStatus();
  }
}
