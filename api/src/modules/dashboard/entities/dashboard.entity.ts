import { ObjectType, Field, Int, Float, InputType } from '@nestjs/graphql';
import { IsOptional, IsString } from 'class-validator';

@ObjectType()
export class StatusCount {
  @Field()
  statusId: string;

  @Field(() => Int)
  count: number;
}

@ObjectType()
export class PriorityCount {
  @Field()
  priorityId: string;

  @Field(() => Int)
  count: number;
}

@ObjectType()
export class CategoryCount {
  @Field()
  categoryId: string;

  @Field(() => Int)
  count: number;
}

@ObjectType()
export class TechnicianCount {
  @Field()
  technicianId: string;

  @Field(() => Int)
  count: number;
}

@ObjectType()
export class MonthCount {
  @Field()
  month: string;

  @Field(() => Int)
  count: number;
}

@ObjectType()
export class RoleCount {
  @Field()
  role: string;

  @Field(() => Int)
  count: number;
}

@ObjectType()
export class UserStats {
  @Field(() => Int)
  total: number;

  @Field(() => [RoleCount])
  byRole: RoleCount[];
}

@ObjectType()
export class DashboardMetrics {
  @Field(() => Int)
  totalIncidents: number;

  @Field(() => Int, { nullable: true })
  totalIncidentsDelta?: number;

  @Field(() => [StatusCount])
  byStatus: StatusCount[];

  @Field(() => [PriorityCount])
  byPriority: PriorityCount[];

  @Field(() => [CategoryCount])
  byCategory: CategoryCount[];

  @Field(() => [TechnicianCount])
  byTechnician: TechnicianCount[];

  @Field(() => [MonthCount])
  byMonth: MonthCount[];

  @Field(() => UserStats)
  userStats: UserStats;

  @Field(() => Float)
  resolutionRate: number;

  @Field(() => Float, { nullable: true })
  resolutionRateDelta?: number;

  @Field(() => Float)
  avgResolutionDays: number;

  @Field(() => [AgingBucket])
  agingBuckets: AgingBucket[];
}

@ObjectType()
export class AgingBucket {
  @Field()
  label: string;

  @Field(() => Int)
  count: number;
}



@InputType()
export class DashboardFilterInput {
  @Field({ nullable: true })
  @IsOptional()
  @IsString()
  period?: string;

  @Field({ nullable: true })
  @IsOptional()
  @IsString()
  startDate?: string;

  @Field({ nullable: true })
  @IsOptional()
  @IsString()
  endDate?: string;

  @Field({ nullable: true })
  @IsOptional()
  @IsString()
  projectId?: string;
}
