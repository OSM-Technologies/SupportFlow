import { Module } from '@nestjs/common';
import { NotificationsService } from './notifications.service';
import { NotificationsResolver } from './graphql/notifications.resolver';
import { SubscriptionsResolver } from './graphql/subscriptions.resolver';

@Module({
  providers: [NotificationsService, NotificationsResolver, SubscriptionsResolver],
  exports: [NotificationsService],
})
export class NotificationsModule {}
