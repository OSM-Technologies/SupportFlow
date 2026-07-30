import { Resolver, Query, Mutation, Args } from '@nestjs/graphql';
import { UseGuards } from '@nestjs/common';
import { CatalogsService } from '../services/catalogs.service';
import { GqlAuthGuard } from '../../../infrastructure/graphql/guards/gql-auth.guard';
import { PermissionGuard } from '../../../infrastructure/graphql/guards/permission.guard';
import { RequirePermission } from '../../../infrastructure/graphql/decorators/permission.decorator';
import { ObjectType, Field, ID, InputType, Int } from '@nestjs/graphql';
import { IsString, IsOptional, IsBoolean, IsInt } from 'class-validator';

@ObjectType('CatalogCategory') class CatalogCategoryType { @Field(() => ID) id: string; @Field() name: string; @Field({ nullable: true }) description?: string; @Field() isActive: boolean; @Field() order: number; }
@ObjectType('CatalogSubcategory') class CatalogSubcategoryType { @Field(() => ID) id: string; @Field() name: string; @Field({ nullable: true }) description?: string; @Field() isActive: boolean; @Field() categoryId: string; }
@ObjectType('CatalogStatus') class CatalogStatusType { @Field(() => ID) id: string; @Field() name: string; @Field({ nullable: true }) description?: string; @Field() order: number; }
@ObjectType('CatalogPriority') class CatalogPriorityType { @Field(() => ID) id: string; @Field() name: string; @Field({ nullable: true }) description?: string; @Field({ nullable: true }) color?: string; @Field() order: number; @Field({ nullable: true }) responseTimeTarget?: number; }
@ObjectType('CatalogTag') class CatalogTagType { @Field(() => ID) id: string; @Field() name: string; @Field({ nullable: true }) color?: string; @Field() isActive: boolean; }

@InputType() class SubcatInput {
  @Field() @IsString() name: string;
  @Field() @IsString() categoryId: string;
  @Field({ nullable: true }) @IsString() @IsOptional() description?: string;
}

@InputType() class CatInput {
  @Field() @IsString() name: string;
  @Field({ nullable: true }) @IsString() @IsOptional() description?: string;
  @Field(() => Int, { nullable: true }) @IsInt() @IsOptional() order?: number;
  @Field({ nullable: true }) @IsBoolean() @IsOptional() isActive?: boolean;
  @Field({ nullable: true }) @IsString() @IsOptional() color?: string;
  @Field({ nullable: true }) @IsString() @IsOptional() categoryId?: string;
}

@Resolver()
@UseGuards(GqlAuthGuard, PermissionGuard)
export class CatalogsResolver {
  constructor(private readonly service: CatalogsService) {}

  @Query(() => [CatalogCategoryType], { name: 'catalogCategories' })
  @RequirePermission('catalogs:read')
  getCategories() { return this.service.findAllCategories(); }

  @Mutation(() => CatalogCategoryType)
  @RequirePermission('catalogs:manage')
  createCategory(@Args('input') input: CatInput) { return this.service.createCategory(input); }

  @Mutation(() => CatalogCategoryType)
  @RequirePermission('catalogs:manage')
  updateCategory(@Args('id') id: string, @Args('input') input: CatInput) { return this.service.updateCategory(id, input); }

  @Query(() => [CatalogSubcategoryType], { name: 'catalogSubcategories' })
  @RequirePermission('catalogs:read')
  getSubcategories(@Args('categoryId', { type: () => String, nullable: true }) categoryId?: string) { return this.service.findAllSubcategories(categoryId); }

  @Mutation(() => CatalogSubcategoryType)
  @RequirePermission('catalogs:manage')
  createSubcategory(@Args('input') input: SubcatInput) { return this.service.createSubcategory(input); }

  @Mutation(() => CatalogSubcategoryType)
  @RequirePermission('catalogs:manage')
  updateSubcategory(@Args('id') id: string, @Args('input') input: CatInput) { return this.service.updateSubcategory(id, input); }

  @Query(() => [CatalogPriorityType], { name: 'catalogPriorities' })
  @RequirePermission('catalogs:read')
  getPriorities() { return this.service.findAllPriorities(); }

  @Mutation(() => CatalogPriorityType)
  @RequirePermission('catalogs:manage')
  createPriority(@Args('input') input: CatInput) { return this.service.createPriority(input); }

  @Mutation(() => CatalogPriorityType)
  @RequirePermission('catalogs:manage')
  updatePriority(@Args('id') id: string, @Args('input') input: CatInput) { return this.service.updatePriority(id, input); }

  @Query(() => [CatalogStatusType], { name: 'catalogStatuses' })
  @RequirePermission('catalogs:read')
  getStatuses() { return this.service.findAllStatuses(); }

  @Mutation(() => CatalogStatusType)
  @RequirePermission('catalogs:manage')
  createStatus(@Args('input') input: CatInput) { return this.service.createStatus(input); }

  @Mutation(() => CatalogStatusType)
  @RequirePermission('catalogs:manage')
  updateStatus(@Args('id') id: string, @Args('input') input: CatInput) { return this.service.updateStatus(id, input); }

  @Query(() => [CatalogTagType], { name: 'catalogTags' })
  @RequirePermission('catalogs:read')
  getTags() { return this.service.findAllTags(); }

  @Mutation(() => CatalogTagType)
  @RequirePermission('catalogs:manage')
  createTag(@Args('input') input: CatInput) { return this.service.createTag(input); }

  @Mutation(() => CatalogTagType)
  @RequirePermission('catalogs:manage')
  updateTag(@Args('id') id: string, @Args('input') input: CatInput) { return this.service.updateTag(id, input); }
}
