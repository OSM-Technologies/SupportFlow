import { ObjectType, Field, Int, Float } from '@nestjs/graphql';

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

  @Field(() => Float)
  avgResolutionDays: number;
}
