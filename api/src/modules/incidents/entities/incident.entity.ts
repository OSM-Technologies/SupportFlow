import { ObjectType, Field, ID } from '@nestjs/graphql';
import { IncidentStatus, IncidentPriority } from '../enums/incident.enums';

@ObjectType('Incident')
export class IncidentEntity {
  @Field(() => ID)
  id: string;

  @Field()
  title: string;

  @Field()
  description: string;

  @Field()
  category: string;

  @Field(() => IncidentPriority)
  priority: IncidentPriority;

  @Field(() => IncidentStatus)
  status: IncidentStatus;

  @Field()
  createdById: string;

  @Field({ nullable: true })
  assignedToId?: string;

  @Field({ nullable: true })
  categoryId?: string;

  @Field({ nullable: true })
  subcategoryId?: string;

  @Field({ nullable: true })
  priorityId?: string;

  @Field({ nullable: true })
  statusId?: string;

  @Field()
  createdAt: Date;

  @Field()
  updatedAt: Date;

  @Field({ nullable: true })
  resolvedAt?: Date;

  @Field({ nullable: true })
  closedAt?: Date;
}
