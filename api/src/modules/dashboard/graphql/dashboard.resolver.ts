import { Resolver, Query } from '@nestjs/graphql';
import { UseGuards } from '@nestjs/common';
import { DashboardService } from '../services/dashboard.service';
import { DashboardMetrics, StatusCount } from '../entities/dashboard.entity';
import { GqlAuthGuard } from '../../../infrastructure/graphql/guards/gql-auth.guard';
import { PermissionGuard } from '../../../infrastructure/graphql/guards/permission.guard';
import { RequirePermission } from '../../../infrastructure/graphql/decorators/permission.decorator';
import { ObjectType, Field, Int, Float } from '@nestjs/graphql';

@ObjectType() class WorkloadStatusCount { @Field() statusId: string; @Field(() => Int) count: number; }
@ObjectType() class WorkloadItem { @Field() technicianId: string; @Field(() => [WorkloadStatusCount]) byStatus: WorkloadStatusCount[]; }
@ObjectType() class ResolutionByStatus { @Field() statusId: string; @Field(() => Float) avgDays: number; @Field(() => Int) count: number; }

@Resolver(() => DashboardMetrics)
@UseGuards(GqlAuthGuard, PermissionGuard)
export class DashboardResolver {
  constructor(private readonly dashboardService: DashboardService) {}

  @Query(() => DashboardMetrics, { name: 'dashboardMetrics' })
  @RequirePermission('dashboard:read')
  getMetrics() {
    return this.dashboardService.getMetrics();
  }

  @Query(() => [WorkloadItem], { name: 'workloadBreakdown' })
  @RequirePermission('dashboard:read')
  getWorkloadBreakdown() {
    return this.dashboardService.getWorkloadBreakdown();
  }

  @Query(() => [ResolutionByStatus], { name: 'resolutionByStatus' })
  @RequirePermission('dashboard:read')
  getResolutionByStatus() {
    return this.dashboardService.getResolutionByStatus();
  }
}
