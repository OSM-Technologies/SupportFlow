import { ObjectType, Field, ID } from '@nestjs/graphql';

@ObjectType('User')
export class UserEntity {
  @Field(() => ID) id: string;
  @Field() email: string;
  @Field() name: string;
  @Field() role: string;
  @Field() roleId: string;
  @Field() isActive: boolean;
  @Field() createdAt: Date;
  @Field() updatedAt: Date;
}
