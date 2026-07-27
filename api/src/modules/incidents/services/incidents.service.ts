import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../../../infrastructure/prisma/prisma.service';
import { NotificationsService } from '../../notifications/notifications.service';
import { publishNotification, publishComment, publishIncidentUpdate } from '../../../infrastructure/graphql/pubsub';
import {
  CreateIncidentInput,
  UpdateIncidentInput,
  IncidentFilterInput,
  IncidentSortInput,
  CreateCommentInput,
} from '../dto/incident.input';

@Injectable()
export class IncidentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notifications: NotificationsService,
  ) {}

  async findAll(page: number, limit: number, filter?: IncidentFilterInput, sort?: IncidentSortInput) {
    const skip = (page - 1) * limit;
    const where: Record<string, unknown> = { deletedAt: undefined };

    if (filter?.statusId) where.statusId = filter.statusId;
    if (filter?.statusIds?.length) where.statusId = { in: filter.statusIds };
    if (filter?.priorityId) where.priorityId = filter.priorityId;
    if (filter?.priorityIds?.length) where.priorityId = { in: filter.priorityIds };
    if (filter?.categoryId) where.categoryId = filter.categoryId;
    if (filter?.categoryIds?.length) where.categoryId = { in: filter.categoryIds };
    if (filter?.createdById) where.createdById = filter.createdById;
    if (filter?.assignedToId) where.assignedToId = filter.assignedToId;
    if (filter?.assignedToIds?.length) where.assignedToId = { in: filter.assignedToIds };
    if (filter?.projectId) where.projectId = filter.projectId;
    if (filter?.search) {
      where.OR = [
        { title: { contains: filter.search, mode: 'insensitive' } },
        { description: { contains: filter.search, mode: 'insensitive' } },
      ];
    }
    if (filter?.createdAtFrom || filter?.createdAtTo) {
      const createdAtFilter: Record<string, Date> = {};
      if (filter?.createdAtFrom) createdAtFilter.gte = new Date(filter.createdAtFrom);
      if (filter?.createdAtTo) createdAtFilter.lte = new Date(filter.createdAtTo);
      where.createdAt = createdAtFilter;
    }

    const orderBy: Record<string, string> = {};
    if (sort?.field) { orderBy[sort.field] = sort.direction; }
    else { orderBy.createdAt = 'desc'; }

    const [incidents, total] = await Promise.all([
      this.prisma.incident.findMany({ where, skip, take: limit, orderBy }),
      this.prisma.incident.count({ where }),
    ]);

    return { items: incidents, total, page, limit, totalPages: Math.ceil(total / limit) };
  }

  async findById(id: string) {
    const incident = await this.prisma.incident.findFirst({ where: { id } });
    if (!incident) throw new NotFoundException('Incident not found');
    return incident;
  }

  async findByIds(ids: string[]) {
    return this.prisma.incident.findMany({ where: { id: { in: ids } } });
  }

  async create(input: CreateIncidentInput, userId: string) {
    const category = await this.prisma.category.findUnique({ where: { id: input.categoryId } });
    if (!category) throw new BadRequestException('Category not found');
    const priority = await this.prisma.priority.findUnique({ where: { id: input.priorityId } });
    if (!priority) throw new BadRequestException('Priority not found');

    const defStatus = await this.prisma.status.findFirst({ where: { name: 'Nuevo' } });
    const projectId = input.projectId;
    if (projectId) {
      const project = await this.prisma.project.findUnique({ where: { id: projectId } });
      if (!project) throw new BadRequestException('Project not found');
    }

    const incident = await this.prisma.incident.create({
      data: {
        title: input.title,
        description: input.description,
        createdById: userId,
        projectId: projectId ?? '000000000000000000000000',
        categoryId: input.categoryId,
        subcategoryId: input.subcategoryId ?? null,
        priorityId: input.priorityId,
        statusId: defStatus?.id ?? input.categoryId,
      },
    });
    await this.recordEvent(incident.id, 'CREATED', userId, {});
    try {
      const notif = await this.notifications.create(userId, 'INCIDENT_CREATED', 'Incidencia creada', `"${incident.title}" ha sido registrada correctamente.`);
      publishNotification({ id: notif.id, type: notif.type, title: notif.title, message: notif.message, read: false, createdAt: notif.createdAt });
    } catch { /* non-critical */ }
    return incident;
  }

  async update(id: string, input: UpdateIncidentInput, userId: string, userPermissions: string[]) {
    const incident = await this.prisma.incident.findUnique({ where: { id } });
    if (!incident) throw new NotFoundException('Incident not found');

    if (!userPermissions.includes('incidents:assign') && !userPermissions.includes('incidents:manage') && incident.createdById !== userId)
      throw new ForbiddenException('You can only update your own incidents');

    if (!userPermissions.includes('incidents:assign') && input.assignedToId !== undefined)
      throw new ForbiddenException('You cannot change assignment');

    const data: Record<string, unknown> = {};
    if (input.title !== undefined) data.title = input.title;
    if (input.description !== undefined) data.description = input.description;
    if (input.assignedToId !== undefined) data.assignedToId = input.assignedToId;
    if (input.categoryId !== undefined) data.categoryId = input.categoryId;
    if (input.subcategoryId !== undefined) data.subcategoryId = input.subcategoryId;
    if (input.priorityId !== undefined) data.priorityId = input.priorityId;
    if (input.statusId !== undefined) data.statusId = input.statusId;

    const updated = await this.prisma.incident.update({ where: { id }, data });
    if (input.statusId !== undefined && input.statusId !== incident.statusId) {
      await this.recordEvent(id, 'STATUS_CHANGED', userId, { from: incident.statusId, to: updated.statusId });
    }
    return updated;
  }

  async updateStatus(id: string, statusId: string, userId: string) {
    const incident = await this.prisma.incident.findUnique({ where: { id } });
    if (!incident) throw new NotFoundException('Incident not found');

    if (incident.statusId === statusId) return incident;

    const data: Record<string, unknown> = { statusId };
    if (!incident.assignedToId) data.assignedToId = userId;

    const updated = await this.prisma.incident.update({ where: { id }, data });
    await this.recordEvent(id, 'STATUS_CHANGED', userId, { from: incident.statusId, to: statusId });
    return updated;
  }

  async assign(id: string, technicianId: string, currentUserId: string, userPermissions: string[]) {
    const incident = await this.prisma.incident.findUnique({ where: { id } });
    if (!incident) throw new NotFoundException('Incident not found');

    if (!userPermissions.includes('incidents:manage') && userPermissions.includes('incidents:assign')) {
      if (currentUserId !== technicianId) throw new BadRequestException('You can only assign incidents to yourself');
      if (incident.assignedToId && incident.assignedToId !== currentUserId) {
        throw new BadRequestException('Incident is already assigned to another technician');
      }
      if (incident.assignedToId === currentUserId) throw new BadRequestException('Incident is already assigned to you');
    }

    const technician = await this.prisma.user.findUnique({ where: { id: technicianId }, include: { roleRel: true } });
    if (!technician || !technician.isActive) throw new BadRequestException('Technician not found');

    return this.prisma.incident.update({
      where: { id },
      data: { assignedToId: technicianId },
    });
  }

  async remove(id: string) {
    const incident = await this.prisma.incident.findUnique({ where: { id } });
    if (!incident) throw new NotFoundException('Incident not found');
    return this.prisma.incident.update({ where: { id }, data: { deletedAt: new Date() } });
  }

  async addComment(input: CreateCommentInput, userId: string) {
    const incident = await this.prisma.incident.findUnique({ where: { id: input.incidentId } });
    if (!incident) throw new NotFoundException('Incident not found');
    const comment = await this.prisma.comment.create({
      data: { content: input.content, authorId: userId, incidentId: input.incidentId },
    });
    try {
      if (incident.createdById && userId !== incident.createdById) {
        await this.notifications.create(incident.createdById, 'COMMENT_ADDED', 'Nuevo comentario', `Alguien comento en tu incidencia "${incident.title}".`);
      }
      if (incident.assignedToId && userId !== incident.assignedToId) {
        const notif = await this.notifications.create(incident.assignedToId, 'COMMENT_ADDED', 'Nuevo comentario', `Nuevo comentario en "${incident.title}".`);
        publishNotification({ id: notif.id, type: notif.type, title: notif.title, message: notif.message, read: false, createdAt: notif.createdAt });
      }
      publishComment({ id: comment.id, content: comment.content, authorId: userId, incidentId: input.incidentId });
    } catch { /* non-critical */ }
    return comment;
  }

  async getComments(incidentId: string) {
    return this.prisma.comment.findMany({ where: { incidentId }, orderBy: { createdAt: 'asc' } });
  }

  async getCommentsBatch(incidentIds: string[]) {
    const comments = await this.prisma.comment.findMany({
      where: { incidentId: { in: incidentIds } },
      orderBy: { createdAt: 'asc' },
    });
    const grouped = new Map<string, typeof comments>();
    for (const c of comments) {
      const list = grouped.get(c.incidentId) ?? [];
      list.push(c); grouped.set(c.incidentId, list);
    }
    return incidentIds.map((id) => grouped.get(id) ?? []);
  }

  async getStats() {
    const [total, byStatus, byPriority, byCategory] = await Promise.all([
      this.prisma.incident.count({ where: {} }),
      this.prisma.incident.groupBy({ by: ['statusId'], where: {}, _count: { statusId: true } }),
      this.prisma.incident.groupBy({ by: ['priorityId'], where: {}, _count: { priorityId: true } }),
      this.prisma.incident.groupBy({ by: ['categoryId'], where: {}, _count: { categoryId: true } }),
    ]);
    return {
      total,
      byStatus: byStatus.map((s) => ({ statusId: s.statusId, count: s._count?.statusId ?? 0 })),
      byPriority: byPriority.map((p) => ({ priorityId: p.priorityId, count: p._count?.priorityId ?? 0 })),
      byCategory: byCategory.map((c) => ({ categoryId: c.categoryId, count: c._count?.categoryId ?? 0 })),
    };
  }

  async getStatsByTechnician() {
    const result = await this.prisma.incident.groupBy({
      by: ['assignedToId'], where: {}, _count: { assignedToId: true },
    });
    return result.filter((r) => r.assignedToId).map((r) => ({ technicianId: r.assignedToId, count: r._count?.assignedToId ?? 0 }));
  }

  async getStatsByMonth() {
    const incidents = await this.prisma.incident.findMany({ where: {}, select: { createdAt: true } });
    const byMonth = new Map<string, number>();
    for (const i of incidents) {
      const key = i.createdAt.toISOString().slice(0, 7);
      byMonth.set(key, (byMonth.get(key) ?? 0) + 1);
    }
    return Array.from(byMonth.entries()).map(([month, count]) => ({ month, count }));
  }

  async getEvents(incidentId: string) {
    return this.prisma.incidentEvent.findMany({ where: { incidentId }, orderBy: { createdAt: 'asc' } });
  }

  async getAttachments(incidentId: string) {
    return this.prisma.incidentAttachment.findMany({
      where: { incidentId },
      orderBy: { createdAt: 'desc' },
    });
  }

  private async recordEvent(incidentId: string, type: string, actorId: string, metadata: Record<string, unknown>) {
    await this.prisma.incidentEvent.create({
      data: {
        incidentId, type: type as any, actorId,
        metadata: JSON.parse(JSON.stringify(metadata)),
      },
    });
  }
}
