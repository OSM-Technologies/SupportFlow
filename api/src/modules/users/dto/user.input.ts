import { InputType, Field } from '@nestjs/graphql';
import { IsEmail, IsString, MinLength, IsOptional, IsBoolean } from 'class-validator';

@InputType()
export class CreateUserInput {
  @Field() @IsEmail() email: string;
  @Field() @IsString() @MinLength(6) password: string;
  @Field() @IsString() @MinLength(2) name: string;
  @Field() @IsString() roleId: string;
  @Field({ nullable: true }) @IsString() @IsOptional() avatarStorageKey?: string;
}

@InputType()
export class UpdateUserInput {
  @Field({ nullable: true }) @IsString() @IsOptional() email?: string;
  @Field({ nullable: true }) @IsString() @MinLength(2) @IsOptional() name?: string;
  @Field({ nullable: true }) @IsString() @IsOptional() roleId?: string;
  @Field({ nullable: true }) @IsBoolean() @IsOptional() isActive?: boolean;
  @Field({ nullable: true }) @IsString() @IsOptional() avatarStorageKey?: string;
}

@InputType()
export class ChangePasswordInput {
  @Field() @IsString() @MinLength(6) newPassword: string;
}
