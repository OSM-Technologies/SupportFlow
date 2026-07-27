import { Resolver, Query, Mutation, Args, Int } from '@nestjs/graphql';
import { UseGuards } from '@nestjs/common';
import { GqlAuthGuard } from '../../../infrastructure/graphql/guards/gql-auth.guard';
import { PermissionGuard } from '../../../infrastructure/graphql/guards/permission.guard';
import { RequirePermission } from '../../../infrastructure/graphql/decorators/permission.decorator';
import { CurrentUser } from '../../../infrastructure/graphql/decorators/current-user.decorator';
import { ObjectType, Field, ID, Float } from '@nestjs/graphql';
import { FeedbackService } from '../feedback.service';

@ObjectType() class FeedbackType {
  @Field(() => ID) id: string;
  @Field(() => Int) rating: number;
  @Field({ nullable: true }) comment?: string;
  @Field() userId: string;
  @Field() incidentId: string;
  @Field() createdAt: Date;
}

@ObjectType() class SatisfactionType {
  @Field(() => Float) average: number;
  @Field(() => Int) total: number;
}

@ObjectType() class ActivityType {
  @Field(() => ID) id: string;
  @Field() type: string;
  @Field() actorId: string;
  @Field() incidentId: string;
  @Field() createdAt: Date;
}

@Resolver()
@UseGuards(GqlAuthGuard, PermissionGuard)
export class FeedbackResolver {
  constructor(private readonly service: FeedbackService) {}

  @Mutation(() => FeedbackType)
  @RequirePermission('feedback:submit')
  submitFeedback(
    @Args('incidentId') incidentId: string,
    @Args('rating', { type: () => Int }) rating: number,
    @CurrentUser() user: { id: string },
    @Args('comment', { nullable: true }) comment?: string,
  ) {
    return this.service.submit(user.id, incidentId, rating, comment);
  }

  @Query(() => [FeedbackType], { name: 'incidentFeedback' })
  @RequirePermission('feedback:read')
  getFeedback(@Args('incidentId') incidentId: string) {
    return this.service.getForIncident(incidentId);
  }

  @Query(() => SatisfactionType, { name: 'satisfactionMetrics' })
  @RequirePermission('dashboard:read')
  getSatisfaction() {
    return this.service.getAverageSatisfaction();
  }

  @Query(() => [ActivityType], { name: 'recentActivity' })
  @RequirePermission('dashboard:read')
  getRecentActivity(@Args('limit', { type: () => Int, nullable: true }) limit?: number) {
    return this.service.getRecentActivity(limit ?? 10);
  }
}
