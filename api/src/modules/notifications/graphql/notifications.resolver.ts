import { Resolver, Query, Mutation, Args, Int } from '@nestjs/graphql';
import { UseGuards } from '@nestjs/common';
import { GqlAuthGuard } from '../../../infrastructure/graphql/guards/gql-auth.guard';
import { CurrentUser } from '../../../infrastructure/graphql/decorators/current-user.decorator';
import { ObjectType, Field, ID } from '@nestjs/graphql';
import { NotificationsService } from '../notifications.service';

@ObjectType('Notification')
class NotificationType {
  @Field(() => ID) id: string;
  @Field() type: string;
  @Field() title: string;
  @Field() message: string;
  @Field() read: boolean;
  @Field() createdAt: Date;
}

@Resolver()
@UseGuards(GqlAuthGuard)
export class NotificationsResolver {
  constructor(private readonly service: NotificationsService) {}

  @Query(() => [NotificationType], { name: 'myNotifications' })
  getMyNotifications(@CurrentUser() user: { id: string }) {
    return this.service.getForUser(user.id);
  }

  @Query(() => Int, { name: 'unreadNotificationCount' })
  getUnreadCount(@CurrentUser() user: { id: string }) {
    return this.service.getUnreadCount(user.id);
  }

  @Mutation(() => Boolean)
  markNotificationRead(@Args('id') id: string, @CurrentUser() user: { id: string }) {
    return this.service.markAsRead(id, user.id).then(() => true);
  }

  @Mutation(() => Boolean)
  markAllNotificationsRead(@CurrentUser() user: { id: string }) {
    return this.service.markAllRead(user.id).then(() => true);
  }
}
