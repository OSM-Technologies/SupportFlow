import { Resolver, Subscription } from '@nestjs/graphql';
import { ObjectType, Field, ID, InputType } from '@nestjs/graphql';
import { pubsub, NOTIFICATION_RECEIVED, COMMENT_ADDED, INCIDENT_UPDATED } from '../../../infrastructure/graphql/pubsub';

@ObjectType()
class SubNotification {
  @Field(() => ID) id: string;
  @Field() type: string;
  @Field() title: string;
  @Field() message: string;
  @Field() read: boolean;
}

@ObjectType()
class SubComment {
  @Field(() => ID) id: string;
  @Field() content: string;
  @Field() authorId: string;
  @Field() incidentId: string;
}

@ObjectType()
class SubIncidentUpdate {
  @Field(() => ID) id: string;
  @Field() statusId: string;
}

@Resolver()
export class SubscriptionsResolver {
  @Subscription(() => SubNotification, { name: 'notificationReceived' })
  notificationReceived() {
    return pubsub.asyncIterableIterator(NOTIFICATION_RECEIVED);
  }

  @Subscription(() => SubComment, {
    name: 'commentAdded',
    filter: (payload: { commentAdded: { incidentId: string }; incidentId: string }, variables: { incidentId: string }) =>
      payload.commentAdded.incidentId === variables.incidentId,
    resolve: (payload: { commentAdded: { id: string; content: string; authorId: string; incidentId: string } }) => payload.commentAdded,
  })
  commentAdded() {
    return pubsub.asyncIterableIterator(COMMENT_ADDED);
  }

  @Subscription(() => SubIncidentUpdate, { name: 'incidentUpdated' })
  incidentUpdated() {
    return pubsub.asyncIterableIterator(INCIDENT_UPDATED);
  }
}
