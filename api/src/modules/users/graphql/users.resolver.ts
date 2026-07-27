import { Resolver, Query, Mutation, Args, Int } from '@nestjs/graphql';
import { UseGuards } from '@nestjs/common';
import { UsersService } from '../services/users.service';
import { UserEntity } from '../entities/user.entity';
import { CreateUserInput, UpdateUserInput, ChangePasswordInput } from '../dto/user.input';
import { UserRole } from '../enums/user-role.enum';
import { PaginatedResponse } from '../../../infrastructure/graphql/types/paginated.type';
import { GqlAuthGuard } from '../../../infrastructure/graphql/guards/gql-auth.guard';
import { PermissionGuard } from '../../../infrastructure/graphql/guards/permission.guard';
import { RequirePermission } from '../../../infrastructure/graphql/decorators/permission.decorator';
import { CurrentUser } from '../../../infrastructure/graphql/decorators/current-user.decorator';

const PaginatedUserResponse = PaginatedResponse(UserEntity, 'User');

@Resolver(() => UserEntity)
@UseGuards(GqlAuthGuard, PermissionGuard)
export class UsersResolver {
  constructor(private readonly usersService: UsersService) {}

  @Query(() => [UserEntity], { name: 'technicians' })
  @RequirePermission('incidents:assign')
  getTechnicians() {
    return this.usersService.getTechnicians();
  }

  @Query(() => PaginatedUserResponse, { name: 'users' })
  @RequirePermission('users:read')
  getUsers(
    @Args('page', { type: () => Int, defaultValue: 1 }) page: number,
    @Args('limit', { type: () => Int, defaultValue: 10 }) limit: number,
    @Args('role', { type: () => UserRole, nullable: true }) role?: UserRole,
    @Args('search', { type: () => String, nullable: true }) search?: string,
  ) {
    return this.usersService.findAll(page, limit, role, search);
  }

  @Query(() => UserEntity, { name: 'user' })
  @RequirePermission('users:read')
  getUser(@Args('id', { type: () => String }) id: string) {
    return this.usersService.findById(id);
  }

  @Query(() => UserEntity, { name: 'me' })
  getMe(@CurrentUser() user: { id: string }) {
    return this.usersService.findById(user.id);
  }

  @Mutation(() => UserEntity)
  @RequirePermission('users:create')
  createUser(@Args('input') input: CreateUserInput) {
    return this.usersService.create(input);
  }

  @Mutation(() => UserEntity)
  @RequirePermission('users:update')
  updateUser(
    @Args('id', { type: () => String }) id: string,
    @Args('input') input: UpdateUserInput,
    @CurrentUser() currentUser: { id: string },
  ) {
    return this.usersService.update(id, input, currentUser.id);
  }

  @Mutation(() => UserEntity)
  changePassword(
    @Args('id', { type: () => String }) id: string,
    @Args('input') input: ChangePasswordInput,
  ) {
    return this.usersService.changePassword(id, input.newPassword);
  }

  @Mutation(() => UserEntity)
  @RequirePermission('users:delete')
  removeUser(
    @Args('id', { type: () => String }) id: string,
    @CurrentUser() currentUser: { id: string },
  ) {
    return this.usersService.remove(id, currentUser.id);
  }
}
