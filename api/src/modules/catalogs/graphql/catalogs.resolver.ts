import { Resolver, Query, Mutation, Args } from '@nestjs/graphql';
import { UseGuards } from '@nestjs/common';
import { CatalogsService } from '../services/catalogs.service';
import { GqlAuthGuard } from '../../../infrastructure/graphql/guards/gql-auth.guard';
import { ObjectType, Field, ID, InputType } from '@nestjs/graphql';
import { IsString, IsOptional, IsBoolean, IsInt } from 'class-validator';

@ObjectType('CatalogCategory')
export class CatalogCategoryType {
  @Field(() => ID) id: string;
  @Field() name: string;
  @Field({ nullable: true }) description?: string;
  @Field() isActive: boolean;
  @Field() order: number;
}

@ObjectType('CatalogStatus')
export class CatalogStatusType {
  @Field(() => ID) id: string;
  @Field() name: string;
  @Field({ nullable: true }) description?: string;
  @Field() order: number;
}

@ObjectType('CatalogPriority')
export class CatalogPriorityType {
  @Field(() => ID) id: string;
  @Field() name: string;
  @Field({ nullable: true }) description?: string;
  @Field() order: number;
  @Field({ nullable: true }) responseTimeTarget?: number;
}

@ObjectType('CatalogTag')
export class CatalogTagType {
  @Field(() => ID) id: string;
  @Field() name: string;
  @Field({ nullable: true }) color?: string;
  @Field() isActive: boolean;
}

@InputType()
class MutationInput {
  @Field({ nullable: true }) @IsString() @IsOptional() name?: string;
  @Field({ nullable: true }) @IsString() @IsOptional() description?: string;
  @Field({ nullable: true }) @IsInt() @IsOptional() order?: number;
  @Field({ nullable: true }) @IsBoolean() @IsOptional() isActive?: boolean;
  @Field({ nullable: true }) @IsString() @IsOptional() color?: string;
  @Field({ nullable: true }) @IsString() @IsOptional() categoryId?: string;
}

@Resolver()
@UseGuards(GqlAuthGuard)
export class CatalogsResolver {
  constructor(private readonly service: CatalogsService) {}

  @Query(() => [CatalogCategoryType], { name: 'catalogCategories' })
  getCategories() { return this.service.findAllCategories(); }

  @Query(() => [CatalogStatusType], { name: 'catalogStatuses' })
  getStatuses() { return this.service.findAllStatuses(); }

  @Query(() => [CatalogPriorityType], { name: 'catalogPriorities' })
  getPriorities() { return this.service.findAllPriorities(); }

  @Query(() => [CatalogTagType], { name: 'catalogTags' })
  getTags() { return this.service.findAllTags(); }

  @Query(() => [CatalogCategoryType], { name: 'catalogSubcategories' })
  getSubcategories(@Args('categoryId', { type: () => String, nullable: true }) categoryId?: string) {
    return this.service.findAllSubcategories(categoryId);
  }

  @Mutation(() => CatalogCategoryType)
  updateCategory(@Args('id') id: string, @Args('input') input: MutationInput) {
    return this.service.updateCategory(id, input);
  }

  @Mutation(() => CatalogCategoryType)
  createCategory(@Args('input') input: MutationInput) {
    return this.service.createCategory({ name: input.name!, description: input.description, order: input.order });
  }

  @Mutation(() => CatalogTagType)
  createTag(@Args('input') input: MutationInput) {
    return this.service.createTag({ name: input.name!, color: input.color });
  }

  @Mutation(() => CatalogTagType)
  updateTag(@Args('id') id: string, @Args('input') input: MutationInput) {
    return this.service.updateTag(id, input);
  }
}
