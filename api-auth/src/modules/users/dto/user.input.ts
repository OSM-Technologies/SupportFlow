import { InputType, Field } from '@nestjs/graphql';
import { IsEmail, IsString, MinLength, IsOptional, IsBoolean, Matches } from 'class-validator';

@InputType()
export class CreateUserInput {
  @Field() @IsEmail() email: string;
  @Field() @IsString() @MinLength(8) @Matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).*$/, { message: 'Password must contain uppercase, lowercase, number and special character' }) password: string;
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
  @Field() @IsString() @MinLength(8) @Matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).*$/, { message: 'Password must contain uppercase, lowercase, number and special character' }) newPassword: string;
}
