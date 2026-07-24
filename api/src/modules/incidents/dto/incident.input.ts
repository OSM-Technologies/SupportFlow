import { InputType, Field } from '@nestjs/graphql';
import { IsString, MinLength, IsEnum, IsOptional } from 'class-validator';
import { IncidentPriority } from '../enums/incident.enums';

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
  category: string;

  @Field(() => IncidentPriority, { defaultValue: IncidentPriority.MEDIUM })
  @IsEnum(IncidentPriority)
  @IsOptional()
  priority?: IncidentPriority;

  @Field({ nullable: true })
  @IsString()
  @IsOptional()
  categoryId?: string;

  @Field({ nullable: true })
  @IsString()
  @IsOptional()
  subcategoryId?: string;

  @Field({ nullable: true })
  @IsString()
  @IsOptional()
  priorityId?: string;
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
  category?: string;

  @Field(() => IncidentPriority, { nullable: true })
  @IsEnum(IncidentPriority)
  @IsOptional()
  priority?: IncidentPriority;

  @Field({ nullable: true })
  @IsString()
  @IsOptional()
  assignedToId?: string;

  @Field({ nullable: true })
  @IsString()
  @IsOptional()
  categoryId?: string;

  @Field({ nullable: true })
  @IsString()
  @IsOptional()
  subcategoryId?: string;

  @Field({ nullable: true })
  @IsString()
  @IsOptional()
  priorityId?: string;

  @Field({ nullable: true })
  @IsString()
  @IsOptional()
  statusId?: string;
}

@InputType()
export class IncidentFilterInput {
  @Field(() => IncidentPriority, { nullable: true })
  @IsEnum(IncidentPriority)
  @IsOptional()
  priority?: IncidentPriority;

  @Field({ nullable: true })
  @IsString()
  @IsOptional()
  status?: string;

  @Field({ nullable: true })
  @IsString()
  @IsOptional()
  category?: string;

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
