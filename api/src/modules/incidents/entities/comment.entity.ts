import { ObjectType, Field, ID } from '@nestjs/graphql';
import { IncidentStatus, IncidentPriority } from '../enums/incident.enums';

@ObjectType('Comment')
export class CommentEntity {
  @Field(() => ID)
  id: string;

  @Field()
  content: string;

  @Field()
  authorId: string;

  @Field()
  incidentId: string;

  @Field()
  createdAt: Date;

  @Field()
  updatedAt: Date;
}
