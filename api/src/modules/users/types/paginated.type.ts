import { Type } from '@nestjs/common';
import { Field, ObjectType, Int } from '@nestjs/graphql';

export interface Paginated<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export function PaginatedResponse<T>(classRef: Type<T>): Type<Paginated<T>> {
  @ObjectType({ isAbstract: true })
  abstract class PaginatedType implements Paginated<T> {
    @Field(() => [classRef])
    items: T[];

    @Field(() => Int)
    total: number;

    @Field(() => Int)
    page: number;

    @Field(() => Int)
    limit: number;

    @Field(() => Int)
    totalPages: number;
  }

  return PaginatedType as Type<Paginated<T>>;
}
