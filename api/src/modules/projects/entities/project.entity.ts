import { ObjectType, Field, ID } from '@nestjs/graphql';

@ObjectType('ProjectUser')
export class ProjectUserEntity {
  @Field()
  userId: string;

  @Field()
  userName: string;

  @Field()
  userEmail: string;

  @Field()
  userRole: string;
}

@ObjectType('Project')
export class ProjectEntity {
  @Field(() => ID)
  id: string;

  @Field()
  name: string;

  @Field({ nullable: true })
  description?: string;

  @Field()
  isActive: boolean;

  @Field()
  createdAt: Date;

  @Field()
  updatedAt: Date;

  @Field(() => [ProjectUserEntity])
  users: ProjectUserEntity[];
}
