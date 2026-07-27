import { InputType, Field } from '@nestjs/graphql';
import { IsString, MinLength, IsOptional } from 'class-validator';

@InputType()
export class CreateIncidentInput {
  @Field()
  @IsString()
  @MinLength(3)
  title: string;

  @Field()
  @IsString()
  @MinLength(10)
  description: string;

  @Field()
  @IsString()
  categoryId: string;

  @Field()
  @IsString()
  priorityId: string;

  @Field({ nullable: true })
  @IsString()
  @IsOptional()
  subcategoryId?: string;

  @Field({ nullable: true })
  @IsString()
  @IsOptional()
  projectId?: string;
}

@InputType()
export class UpdateIncidentInput {
  @Field({ nullable: true })
  @IsString()
  @MinLength(3)
  @IsOptional()
  title?: string;

  @Field({ nullable: true })
  @IsString()
  @MinLength(10)
  @IsOptional()
  description?: string;

  @Field({ nullable: true })
  @IsString()
  @IsOptional()
  categoryId?: string;

  @Field({ nullable: true })
  @IsString()
  @IsOptional()
  priorityId?: string;

  @Field({ nullable: true })
  @IsString()
  @IsOptional()
  subcategoryId?: string;

  @Field({ nullable: true })
  @IsString()
  @IsOptional()
  statusId?: string;

  @Field({ nullable: true })
  @IsString()
  @IsOptional()
  assignedToId?: string;

  @Field({ nullable: true })
  @IsString()
  @IsOptional()
  projectId?: string;
}

@InputType()
export class IncidentFilterInput {
  @Field({ nullable: true })
  @IsString()
  @IsOptional()
  statusId?: string;

  @Field(() => [String], { nullable: true })
  @IsOptional()
  statusIds?: string[];

  @Field({ nullable: true })
  @IsString()
  @IsOptional()
  priorityId?: string;

  @Field(() => [String], { nullable: true })
  @IsOptional()
  priorityIds?: string[];

  @Field({ nullable: true })
  @IsString()
  @IsOptional()
  categoryId?: string;

  @Field(() => [String], { nullable: true })
  @IsOptional()
  categoryIds?: string[];

  @Field({ nullable: true })
  @IsString()
  @IsOptional()
  search?: string;

  @Field({ nullable: true })
  @IsString()
  @IsOptional()
  createdById?: string;

  @Field({ nullable: true })
  @IsString()
  @IsOptional()
  assignedToId?: string;

  @Field(() => [String], { nullable: true })
  @IsOptional()
  assignedToIds?: string[];

  @Field({ nullable: true })
  @IsString()
  @IsOptional()
  projectId?: string;

  @Field({ nullable: true })
  @IsString()
  @IsOptional()
  createdAtFrom?: string;

  @Field({ nullable: true })
  @IsString()
  @IsOptional()
  createdAtTo?: string;
}

@InputType()
export class IncidentSortInput {
  @Field({ defaultValue: 'createdAt' })
  @IsString()
  @IsOptional()
  field: string;

  @Field({ defaultValue: 'desc' })
  @IsString()
  @IsOptional()
  direction: string;
}

@InputType()
export class CreateCommentInput {
  @Field()
  @IsString()
  @MinLength(1)
  content: string;

  @Field()
  @IsString()
  incidentId: string;
}
