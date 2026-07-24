import { ObjectType, Field, ID } from '@nestjs/graphql';
import GraphQLJSON from 'graphql-type-json';

@ObjectType('IncidentEvent')
export class IncidentEventEntity {
  @Field(() => ID)
  id: string;

  @Field()
  type: string;

  @Field()
  actorId: string;

  @Field()
  incidentId: string;

  @Field(() => GraphQLJSON, { nullable: true })
  metadata?: Record<string, unknown>;

  @Field()
  createdAt: Date;
}
