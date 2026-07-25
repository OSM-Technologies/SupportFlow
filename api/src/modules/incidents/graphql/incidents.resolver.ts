import {
  Resolver,
  Query,
  Mutation,
  Args,
  Int,
  ResolveField,
  Parent,
} from '@nestjs/graphql';
import { UseGuards } from '@nestjs/common';
import { IncidentsService } from '../services/incidents.service';
import { IncidentEntity } from '../entities/incident.entity';
import { CommentEntity } from '../entities/comment.entity';
import { IncidentEventEntity } from '../entities/incident-event.entity';
import { IncidentAttachmentEntity } from '../entities/incident-attachment.entity';
import {
  CreateIncidentInput,
  UpdateIncidentInput,
  IncidentFilterInput,
  IncidentSortInput,
  CreateCommentInput,
} from '../dto/incident.input';
import { PaginatedResponse } from '../../../infrastructure/graphql/types/paginated.type';
import { GqlAuthGuard } from '../../../infrastructure/graphql/guards/gql-auth.guard';
import { RolesGuard } from '../../../infrastructure/graphql/guards/roles.guard';
import { Roles } from '../../../infrastructure/graphql/decorators/roles.decorator';
import { CurrentUser } from '../../../infrastructure/graphql/decorators/current-user.decorator';
import { UsersLoader } from '../../users/loaders/users.loader';
import { CommentsLoader } from '../loaders/comments.loader';
import { UserEntity } from '../../users/entities/user.entity';
import { IncidentStatus, IncidentPriority } from '../enums/incident.enums';
import { UserDTO } from '../../users/types/user-dto.type';
import { CommentDTO } from '../types/comment-dto.type';

const PaginatedIncidentResponse = PaginatedResponse(IncidentEntity, 'Incident');

interface CurrentUserType {
  id: string;
  email: string;
  name: string;
  role: string;
}

@Resolver(() => IncidentEntity)
@UseGuards(GqlAuthGuard)
export class IncidentsResolver {
  constructor(
    private readonly incidentsService: IncidentsService,
    private readonly usersLoader: UsersLoader,
    private readonly commentsLoader: CommentsLoader,
  ) {}

  @Query(() => PaginatedIncidentResponse, { name: 'incidents' })
  getIncidents(
    @Args('page', { type: () => Int, defaultValue: 1 }) page: number,
    @Args('limit', { type: () => Int, defaultValue: 10 }) limit: number,
    @Args('filter', { type: () => IncidentFilterInput, nullable: true })
    filter?: IncidentFilterInput,
    @Args('sort', { type: () => IncidentSortInput, nullable: true })
    sort?: IncidentSortInput,
  ) {
    return this.incidentsService.findAll(page, limit, filter, sort);
  }

  @Query(() => [IncidentEntity], { name: 'myIncidents' })
  getMyIncidents(
    @CurrentUser() user: CurrentUserType,
    @Args('page', { type: () => Int, defaultValue: 1 }) page: number,
    @Args('limit', { type: () => Int, defaultValue: 10 }) limit: number,
    @Args('status', { type: () => String, nullable: true }) status?: string,
  ) {
    const filter: IncidentFilterInput = { createdById: user.id, statusId: status };
    return this.incidentsService.findAll(page, limit, filter).then((r) => r.items);
  }

  @Query(() => IncidentEntity, { name: 'incident' })
  getIncident(@Args('id', { type: () => String }) id: string) {
    return this.incidentsService.findById(id);
  }

  @Mutation(() => IncidentEntity)
  createIncident(
    @Args('input') input: CreateIncidentInput,
    @CurrentUser() user: CurrentUserType,
  ) {
    return this.incidentsService.create(input, user.id);
  }

  @Mutation(() => IncidentEntity)
  updateIncident(
    @Args('id', { type: () => String }) id: string,
    @Args('input') input: UpdateIncidentInput,
    @CurrentUser() user: CurrentUserType,
  ) {
    return this.incidentsService.update(id, input, user.id, user.role);
  }

  @Mutation(() => IncidentEntity)
  @UseGuards(RolesGuard)
  @Roles('TECHNICIAN', 'ADMIN')
  updateIncidentStatus(
    @Args('id', { type: () => String }) id: string,
    @Args('status', { type: () => String }) status: string,
    @CurrentUser() user: CurrentUserType,
  ) {
    return this.incidentsService.updateStatus(id, status, user.id);
  }

  @Mutation(() => IncidentEntity)
  @UseGuards(RolesGuard)
  @Roles('TECHNICIAN', 'ADMIN')
  assignIncident(
    @Args('id', { type: () => String }) id: string,
    @Args('technicianId', { type: () => String }) technicianId: string,
    @CurrentUser() user: CurrentUserType,
  ) {
    return this.incidentsService.assign(id, technicianId, user.id, user.role);
  }

  @Mutation(() => IncidentEntity)
  @UseGuards(RolesGuard)
  @Roles('ADMIN')
  removeIncident(@Args('id', { type: () => String }) id: string) {
    return this.incidentsService.remove(id);
  }

  @Mutation(() => CommentEntity)
  async addComment(
    @Args('input') input: CreateCommentInput,
    @CurrentUser() user: CurrentUserType,
  ) {
    const comment = await this.incidentsService.addComment(input, user.id);
    this.commentsLoader.batch.clear(input.incidentId);
    return comment;
  }

  @ResolveField('createdBy', () => UserEntity)
  getCreatedBy(@Parent() incident: IncidentEntity): Promise<UserDTO | null> {
    return this.usersLoader.batch.load(incident.createdById);
  }

  @ResolveField('assignedTo', () => UserEntity, { nullable: true })
  getAssignedTo(@Parent() incident: IncidentEntity): Promise<UserDTO | null> | null {
    if (!incident.assignedToId) return null;
    return this.usersLoader.batch.load(incident.assignedToId);
  }

  @ResolveField('comments', () => [CommentEntity])
  getComments(@Parent() incident: IncidentEntity): Promise<CommentDTO[]> {
    return this.commentsLoader.batch.load(incident.id);
  }

  @ResolveField('attachments', () => [IncidentAttachmentEntity])
  getAttachments(@Parent() incident: IncidentEntity) {
    return this.incidentsService.getAttachments(incident.id);
  }

  @Query(() => [IncidentEventEntity], { name: 'incidentEvents' })
  getIncidentEvents(@Args('incidentId', { type: () => String }) incidentId: string) {
    return this.incidentsService.getEvents(incidentId);
  }
}
