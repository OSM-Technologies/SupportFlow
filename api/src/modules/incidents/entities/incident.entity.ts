import { ObjectType, Field, ID } from '@nestjs/graphql';

@ObjectType('Incident')
export class IncidentEntity {
  @Field(() => ID)
  id: string;

  @Field()
  title: string;

  @Field()
  description: string;

  @Field()
  categoryId: string;

  @Field()
  priorityId: string;

  @Field()
  statusId: string;

  @Field()
  createdById: string;

  @Field()
  projectId: string;

  @Field({ nullable: true })
  subcategoryId?: string;

  @Field({ nullable: true })
  assignedToId?: string;

  @Field()
  createdAt: Date;

  @Field()
  updatedAt: Date;

  @Field({ nullable: true })
  resolvedAt?: Date;

  @Field({ nullable: true })
  closedAt?: Date;
}
