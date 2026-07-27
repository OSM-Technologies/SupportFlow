import {
  Resolver,
  Query,
  Mutation,
  Args,
  ResolveField,
  Parent,
} from '@nestjs/graphql';
import { UseGuards } from '@nestjs/common';
import { ProjectsService } from '../services/projects.service';
import { ProjectEntity, ProjectUserEntity } from '../entities/project.entity';
import { CreateProjectInput, UpdateProjectInput } from '../dto/project.input';
import { GqlAuthGuard } from '../../../infrastructure/graphql/guards/gql-auth.guard';
import { PermissionGuard } from '../../../infrastructure/graphql/guards/permission.guard';
import { RequirePermission } from '../../../infrastructure/graphql/decorators/permission.decorator';
import { CurrentUser } from '../../../infrastructure/graphql/decorators/current-user.decorator';

interface CurrentUserType {
  id: string;
  email: string;
  name: string;
  role: string;
}

@Resolver(() => ProjectEntity)
@UseGuards(GqlAuthGuard, PermissionGuard)
export class ProjectsResolver {
  constructor(private readonly service: ProjectsService) {}

  @Query(() => [ProjectEntity], { name: 'myProjects' })
  async getMyProjects(@CurrentUser() user: CurrentUserType) {
    return this.service.findMyProjects(user.id);
  }

  @Query(() => [ProjectEntity], { name: 'projects' })
  @RequirePermission('projects:read')
  async getProjects(@CurrentUser() user: CurrentUserType) {
    return this.service.findAll(user.role, user.id);
  }

  @Query(() => ProjectEntity, { name: 'project' })
  @RequirePermission('projects:read')
  async getProject(@Args('id') id: string) {
    return this.service.findById(id);
  }

  @Mutation(() => ProjectEntity)
  @RequirePermission('projects:manage')
  async createProject(@Args('input') input: CreateProjectInput) {
    return this.service.create(input);
  }

  @Mutation(() => ProjectEntity)
  @RequirePermission('projects:manage')
  async updateProject(
    @Args('id') id: string,
    @Args('input') input: UpdateProjectInput,
  ) {
    return this.service.update(id, input);
  }

  @Mutation(() => ProjectEntity)
  @RequirePermission('projects:manage')
  async removeProject(@Args('id') id: string) {
    return this.service.remove(id);
  }

  @Mutation(() => ProjectEntity)
  @RequirePermission('projects:manage')
  async assignUserToProject(
    @Args('projectId') projectId: string,
    @Args('userId') userId: string,
  ) {
    return this.service.assignUser(projectId, userId);
  }

  @Mutation(() => ProjectEntity)
  @RequirePermission('projects:manage')
  async removeUserFromProject(
    @Args('projectId') projectId: string,
    @Args('userId') userId: string,
  ) {
    return this.service.removeUser(projectId, userId);
  }

  @ResolveField('users', () => [ProjectUserEntity])
  resolveUsers(@Parent() project: any) {
    return (project.userProjects ?? []).map(
      (up: { user?: { id: string; name: string; email: string; role: string } }) => ({
        userId: up.user?.id ?? '',
        userName: up.user?.name ?? 'Desconocido',
        userEmail: up.user?.email ?? '',
        userRole: up.user?.role ?? 'USER',
      }),
    );
  }
}
