import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../../../infrastructure/prisma/prisma.service';
import {
  CreateIncidentInput,
  UpdateIncidentInput,
  IncidentFilterInput,
  IncidentSortInput,
  CreateCommentInput,
} from '../dto/incident.input';
import { IncidentStatus } from '../enums/incident.enums';
import { UserRole } from '../../users/enums/user-role.enum';

@Injectable()
export class IncidentsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(
    page: number,
    limit: number,
    filter?: IncidentFilterInput,
    sort?: IncidentSortInput,
  ) {
    const skip = (page - 1) * limit;
    const where: Record<string, unknown> = { deletedAt: null };

    if (filter?.status) {
      where.status = filter.status;
    }

    if (filter?.priority) {
      where.priority = filter.priority;
    }

    if (filter?.category) {
      where.category = filter.category;
    }

    if (filter?.createdById) {
      where.createdById = filter.createdById;
    }

    if (filter?.assignedToId) {
      where.assignedToId = filter.assignedToId;
    }

    if (filter?.search) {
      where.OR = [
        { title: { contains: filter.search, mode: 'insensitive' } },
        { description: { contains: filter.search, mode: 'insensitive' } },
      ];
    }

    const orderBy: Record<string, string> = {};
    if (sort?.field) {
      orderBy[sort.field] = sort.direction;
    } else {
      orderBy.createdAt = 'desc';
    }

    const [incidents, total] = await Promise.all([
      this.prisma.incident.findMany({
        where,
        skip,
        take: limit,
        orderBy,
      }),
      this.prisma.incident.count({ where }),
    ]);

    return {
      items: incidents,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async findById(id: string) {
    const incident = await this.prisma.incident.findFirst({
      where: { id, deletedAt: null },
    });

    if (!incident) {
      throw new NotFoundException('Incident not found');
    }

    return incident;
  }

  async findByIds(ids: string[]) {
    return this.prisma.incident.findMany({
      where: { id: { in: ids }, deletedAt: null },
    });
  }

  async create(input: CreateIncidentInput, userId: string) {
    const incident = await this.prisma.incident.create({
      data: {
        title: input.title,
        description: input.description,
        category: input.category,
        priority: input.priority,
        createdById: userId,
        categoryId: input.categoryId ?? null,
        subcategoryId: input.subcategoryId ?? null,
        priorityId: input.priorityId ?? null,
      },
    });

    await this.recordEvent(incident.id, 'CREATED', userId, {});
    return incident;
  }

  async update(id: string, input: UpdateIncidentInput, userId: string, userRole: string) {
    const incident = await this.prisma.incident.findUnique({
      where: { id },
    });

    if (!incident) {
      throw new NotFoundException('Incident not found');
    }

    if (userRole === 'USER' && incident.createdById !== userId) {
      throw new ForbiddenException('You can only update your own incidents');
    }

    if (userRole === 'USER' && incident.status !== IncidentStatus.PENDING) {
      throw new ForbiddenException('You can only update pending incidents');
    }

    if (userRole === 'USER' && input.assignedToId !== undefined) {
      throw new ForbiddenException('You cannot change assignment');
    }

    const data: Record<string, unknown> = {};
    if (input.title !== undefined) data.title = input.title;
    if (input.description !== undefined) data.description = input.description;
    if (input.category !== undefined) data.category = input.category;
    if (input.priority !== undefined) data.priority = input.priority;
    if (input.assignedToId !== undefined) data.assignedToId = input.assignedToId;
    if (input.categoryId !== undefined) data.categoryId = input.categoryId;
    if (input.subcategoryId !== undefined) data.subcategoryId = input.subcategoryId;
    if (input.priorityId !== undefined) data.priorityId = input.priorityId;
    if (input.statusId !== undefined) data.statusId = input.statusId;

    const updated = await this.prisma.incident.update({
      where: { id },
      data,
    });

    if (input.statusId !== undefined && input.statusId !== incident.statusId) {
      await this.recordEvent(id, 'STATUS_CHANGED', userId, {
        from: incident.status,
        to: updated.status,
      });
    }

    return updated;
  }

  async updateStatus(id: string, status: IncidentStatus, userId: string) {
    const incident = await this.prisma.incident.findUnique({
      where: { id },
    });

    if (!incident) {
      throw new NotFoundException('Incident not found');
    }

    const data: Record<string, unknown> = { status };

    if (status === IncidentStatus.IN_PROGRESS && !incident.assignedToId) {
      data.assignedToId = userId;
    }

    if (status === IncidentStatus.RESOLVED && !incident.resolvedAt) {
      data.resolvedAt = new Date();
    }

    if (status === IncidentStatus.CLOSED && !incident.closedAt) {
      data.closedAt = new Date();
    }

    const updated = await this.prisma.incident.update({
      where: { id },
      data,
    });

    await this.recordEvent(id, 'STATUS_CHANGED', userId, {
      from: incident.status,
      to: status,
    });

    return updated;
  }

  async assign(id: string, technicianId: string) {
    const incident = await this.prisma.incident.findUnique({
      where: { id },
    });

    if (!incident) {
      throw new NotFoundException('Incident not found');
    }

    const technician = await this.prisma.user.findUnique({
      where: { id: technicianId },
    });

    if (!technician || !technician.isActive) {
      throw new BadRequestException('Technician not found or inactive');
    }

    if (technician.role !== UserRole.TECHNICIAN && technician.role !== UserRole.ADMIN) {
      throw new BadRequestException('User is not a technician or admin');
    }

    return this.prisma.incident.update({
      where: { id },
      data: {
        assignedToId: technicianId,
        status: incident.status === IncidentStatus.PENDING ? IncidentStatus.IN_PROGRESS : incident.status,
      },
    });
  }

  async remove(id: string) {
    const incident = await this.prisma.incident.findUnique({
      where: { id },
    });

    if (!incident) {
      throw new NotFoundException('Incident not found');
    }

    return this.prisma.incident.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
  }

  async addComment(input: CreateCommentInput, userId: string) {
    const incident = await this.prisma.incident.findUnique({
      where: { id: input.incidentId },
    });

    if (!incident) {
      throw new NotFoundException('Incident not found');
    }

    return this.prisma.comment.create({
      data: {
        content: input.content,
        authorId: userId,
        incidentId: input.incidentId,
      },
    });
  }

  async getComments(incidentId: string) {
    return this.prisma.comment.findMany({
      where: { incidentId },
      orderBy: { createdAt: 'asc' },
    });
  }

  async getCommentsBatch(incidentIds: string[]) {
    const comments = await this.prisma.comment.findMany({
      where: { incidentId: { in: incidentIds } },
      orderBy: { createdAt: 'asc' },
    });

    const grouped = new Map<string, typeof comments>();
    for (const comment of comments) {
      const list = grouped.get(comment.incidentId) ?? [];
      list.push(comment);
      grouped.set(comment.incidentId, list);
    }

    return incidentIds.map((id) => grouped.get(id) ?? []);
  }

  async getStats() {
    const [total, byStatus, byPriority, byCategory] = await Promise.all([
      this.prisma.incident.count({ where: { deletedAt: null } }),
      this.prisma.incident.groupBy({
        by: ['status'],
        where: { deletedAt: null },
        _count: { status: true },
      }),
      this.prisma.incident.groupBy({
        by: ['priority'],
        where: { deletedAt: null },
        _count: { priority: true },
      }),
      this.prisma.incident.groupBy({
        by: ['category'],
        where: { deletedAt: null },
        _count: { category: true },
      }),
    ]);

    return {
      total,
      byStatus: byStatus.map((s) => ({ status: s.status, count: s._count.status })),
      byPriority: byPriority.map((p) => ({ priority: p.priority, count: p._count.priority })),
      byCategory: byCategory.map((c) => ({ category: c.category, count: c._count.category })),
    };
  }

  async getStatsByTechnician() {
    const result = await this.prisma.incident.groupBy({
      by: ['assignedToId'],
      where: { deletedAt: null },
      _count: { assignedToId: true },
    });

    return result
      .filter((r) => r.assignedToId)
      .map((r) => ({
        technicianId: r.assignedToId,
        count: r._count.assignedToId,
      }));
  }

  async getStatsByMonth() {
    const incidents = await this.prisma.incident.findMany({
      where: { deletedAt: null },
      select: { createdAt: true },
    });

    const byMonth = new Map<string, number>();
    for (const incident of incidents) {
      const key = incident.createdAt.toISOString().slice(0, 7);
      byMonth.set(key, (byMonth.get(key) ?? 0) + 1);
    }

    return Array.from(byMonth.entries()).map(([month, count]) => ({
      month,
      count,
    }));
  }

  async getEvents(incidentId: string) {
    return this.prisma.incidentEvent.findMany({
      where: { incidentId },
      orderBy: { createdAt: 'asc' },
    });
  }

  private async recordEvent(
    incidentId: string,
    type: string,
    actorId: string,
    metadata: Record<string, unknown>,
  ) {
    const typeEnum = type as import('@prisma/client').IncidentEventType;
    await this.prisma.incidentEvent.create({
      data: {
        incidentId,
        type: typeEnum,
        actorId,
        metadata: JSON.parse(JSON.stringify(metadata)),
      },
    });
  }
}
