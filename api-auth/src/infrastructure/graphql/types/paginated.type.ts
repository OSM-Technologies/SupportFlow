import { Field, ObjectType, Int } from '@nestjs/graphql';
import { Type } from '@nestjs/common';

export interface Paginated<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export function PaginatedResponse<T>(classRef: Type<T>, suffix: string): Type<Paginated<T>> {
  @ObjectType(`Paginated${suffix}Response`, { isAbstract: true })
  abstract class PaginatedTypeImpl implements Paginated<T> {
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

  return PaginatedTypeImpl as Type<Paginated<T>>;
}
