import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../infrastructure/prisma/prisma.service';
import { DashboardFilterInput } from '../entities/dashboard.entity';

@Injectable()
export class DashboardService {
  constructor(private readonly prisma: PrismaService) {}

  async getMetrics(filter?: DashboardFilterInput) {
    const dateWhere = this.buildCreatedAtFilter(filter);
    const projectWhere = filter?.projectId ? { projectId: filter.projectId } : {};

    const [
      totalIncidents,
      byStatus,
      byPriority,
      byCategory,
      byTechnician,
      byMonth,
      userStats,
    ] = await Promise.all([
      this.prisma.incident.count({ where: { ...dateWhere, ...projectWhere } }),
      this.prisma.incident.groupBy({
        by: ['statusId'],
        where: { ...dateWhere, ...projectWhere },
        _count: { statusId: true },
      }),
      this.prisma.incident.groupBy({
        by: ['priorityId'],
        where: { ...dateWhere, ...projectWhere },
        _count: { priorityId: true },
      }),
      this.prisma.incident.groupBy({
        by: ['categoryId'],
        where: { ...dateWhere, ...projectWhere },
        _count: { categoryId: true },
      }),
      this.prisma.incident.groupBy({
        by: ['assignedToId'],
        where: { ...dateWhere, ...projectWhere },
        _count: { assignedToId: true },
      }),
      this.getMonthlyStats(filter),
      this.getUserStats(),
    ]);

    const resolvedStatuses = await this.prisma.status.findMany({
      where: { name: { in: ['Resuelta', 'Cerrada'] } },
      select: { id: true },
    });
    const resolvedIds = resolvedStatuses.map(s => s.id);
    const resolved = byStatus
      .filter((s) => resolvedIds.includes(s.statusId))
      .reduce((sum, s) => sum + (s._count?.statusId ?? 0), 0);
    const resolutionRate =
      totalIncidents > 0
        ? (resolved / totalIncidents) * 100
        : 0;

    const avgResolutionDays = await this.getAvgResolutionDays(filter);
    const totalIncidentsDelta = await this.getIncidentsDelta(filter?.projectId);
    const resolutionRateDelta = await this.getResolutionRateDelta(resolvedIds, filter?.projectId);
    const agingBuckets = await this.getAgingBuckets(filter);

    return {
      totalIncidents,
      totalIncidentsDelta: totalIncidentsDelta ?? undefined,
      byStatus: byStatus.map((s) => ({
        statusId: s.statusId,
        count: s._count?.statusId ?? 0,
      })),
      byPriority: byPriority.map((p) => ({
        priorityId: p.priorityId,
        count: p._count?.priorityId ?? 0,
      })),
      byCategory: byCategory.map((c) => ({
        categoryId: c.categoryId,
        count: c._count?.categoryId ?? 0,
      })),
      byTechnician: byTechnician
        .filter((t) => t.assignedToId)
        .map((t) => ({
          technicianId: t.assignedToId!,
          count: t._count.assignedToId,
        })),
      byMonth,
      userStats,
      resolutionRate: Math.round(resolutionRate * 100) / 100,
      resolutionRateDelta: resolutionRateDelta ?? undefined,
      avgResolutionDays: Math.round(avgResolutionDays * 100) / 100,
      agingBuckets,
    };
  }

  private async getMonthlyStats(filter?: DashboardFilterInput) {
    const dateFilter = this.parseDateFilter(filter);
    const projectId = filter?.projectId;
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);

    const startDate = dateFilter.startDate && dateFilter.startDate > sixMonthsAgo
      ? dateFilter.startDate
      : sixMonthsAgo;

    const where: Record<string, unknown> = {
      createdAt: { gte: startDate, ...(dateFilter.endDate ? { lte: dateFilter.endDate } : {}) },
    };
    if (projectId) where.projectId = projectId;

    const incidents = await this.prisma.incident.findMany({
      where,
      select: { createdAt: true },
    });

    const byMonth = new Map<string, number>();
    for (const incident of incidents) {
      const key = incident.createdAt.toISOString().slice(0, 7);
      byMonth.set(key, (byMonth.get(key) ?? 0) + 1);
    }

    return Array.from(byMonth.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([month, count]) => ({ month, count }));
  }

  private async getUserStats() {
    const [total, byRoleId] = await Promise.all([
      this.prisma.user.count(),
      this.prisma.user.groupBy({
        by: ['roleId'],
        _count: { roleId: true },
      }),
    ]);
    return {
      total,
      byRole: byRoleId.map((r) => ({
        role: r.roleId,
        count: r._count?.roleId ?? 0,
      })),
    };
  }

  private async getAvgResolutionDays(filter?: DashboardFilterInput): Promise<number> {
    const dateWhere = this.buildCreatedAtFilter(filter);
    const projectId = filter?.projectId;
    const resolvedIds = await this.prisma.status.findMany({
      where: { name: { in: ['Resuelta', 'Cerrada'] } },
      select: { id: true },
    });
    const where: Record<string, unknown> = {
      statusId: { in: resolvedIds.map(s => s.id) },
      deletedAt: null,
      ...dateWhere,
    };
    if (projectId) where.projectId = projectId;
    const resolvedIncidents = await this.prisma.incident.findMany({
      where,
      select: { createdAt: true, updatedAt: true },
    });

    if (resolvedIncidents.length === 0) return 0;

    const totalDays = resolvedIncidents.reduce((sum, incident) => {
      const diff = incident.updatedAt.getTime() - incident.createdAt.getTime();
      return sum + diff / (1000 * 60 * 60 * 24);
    }, 0);

    return totalDays / resolvedIncidents.length;
  }

  async getWorkloadBreakdown(filter?: DashboardFilterInput) {
    const dateWhere = this.buildCreatedAtFilter(filter);
    const projectId = filter?.projectId;
    const where: Record<string, unknown> = { deletedAt: null, assignedToId: { not: null }, ...dateWhere };
    if (projectId) where.projectId = projectId;
    const incidents = await this.prisma.incident.findMany({
      where,
      select: { assignedToId: true, statusId: true },
    });
    const techMap = new Map<string, Map<string, number>>();
    for (const i of incidents) {
      if (!i.assignedToId) continue;
      if (!techMap.has(i.assignedToId)) techMap.set(i.assignedToId, new Map());
      const statusMap = techMap.get(i.assignedToId)!;
      statusMap.set(i.statusId, (statusMap.get(i.statusId) ?? 0) + 1);
    }
    return Array.from(techMap.entries()).map(([techId, statuses]) => ({
      technicianId: techId,
      byStatus: Array.from(statuses.entries()).map(([statusId, count]) => ({ statusId, count })),
    }));
  }

  async getResolutionByStatus(filter?: DashboardFilterInput) {
    const dateWhere = this.buildCreatedAtFilter(filter);
    const projectId = filter?.projectId;
    const where: Record<string, unknown> = { deletedAt: null, resolvedAt: { not: null }, ...dateWhere };
    if (projectId) where.projectId = projectId;
    const incidents = await this.prisma.incident.findMany({
      where,
      select: { statusId: true, createdAt: true, resolvedAt: true },
    });
    const statusMap = new Map<string, { total: number; count: number }>();
    for (const i of incidents) {
      if (!i.resolvedAt) continue;
      if (!statusMap.has(i.statusId)) statusMap.set(i.statusId, { total: 0, count: 0 });
      const entry = statusMap.get(i.statusId)!;
      entry.total += (new Date(i.resolvedAt).getTime() - new Date(i.createdAt).getTime()) / (1000 * 60 * 60 * 24);
      entry.count++;
    }
    return Array.from(statusMap.entries()).map(([statusId, data]) => ({
      statusId,
      avgDays: Math.round((data.total / data.count) * 100) / 100,
      count: data.count,
    }));
  }

  private async getIncidentsDelta(projectId?: string): Promise<number | null> {
    const now = new Date();
    const thisMonthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const lastMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);

    const baseProjectFilter = projectId ? { projectId } : {};

    const [thisMonthResult, lastMonthResult] = await Promise.all([
      this.prisma.incident.aggregate({
        where: { createdAt: { gte: thisMonthStart }, deletedAt: null, ...baseProjectFilter },
        _count: true,
      }),
      this.prisma.incident.aggregate({
        where: { createdAt: { gte: lastMonthStart, lt: thisMonthStart }, deletedAt: null, ...baseProjectFilter },
        _count: true,
      }),
    ]);

    const thisMonthCount = (thisMonthResult as any)._count ?? 0;
    const lastMonthCount = (lastMonthResult as any)._count ?? 0;

    if (lastMonthCount === 0) return thisMonthCount;
    return ((thisMonthCount as number) - (lastMonthCount as number));
  }

  private async getResolutionRateDelta(resolvedIds: string[], projectId?: string): Promise<number | null> {
    const now = new Date();
    const thisMonthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const lastMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);

    const baseProjectFilter = projectId ? { projectId } : {};

    const [thisTotalResult, lastTotalResult, thisResolvedResult, lastResolvedResult] =
      await Promise.all([
        this.prisma.incident.aggregate({
          where: { createdAt: { gte: thisMonthStart }, deletedAt: null, ...baseProjectFilter },
          _count: true,
        }),
        this.prisma.incident.aggregate({
          where: { createdAt: { gte: lastMonthStart, lt: thisMonthStart }, deletedAt: null, ...baseProjectFilter },
          _count: true,
        }),
        this.prisma.incident.aggregate({
          where: {
            createdAt: { gte: thisMonthStart },
            statusId: { in: resolvedIds },
            deletedAt: null,
            ...baseProjectFilter,
          },
          _count: true,
        }),
        this.prisma.incident.aggregate({
          where: {
            createdAt: { gte: lastMonthStart, lt: thisMonthStart },
            statusId: { in: resolvedIds },
            deletedAt: null,
            ...baseProjectFilter,
          },
          _count: true,
        }),
      ]);

    const thisTotal = (thisTotalResult as any)._count ?? 0;
    const lastTotal = (lastTotalResult as any)._count ?? 0;
    const thisResolved = (thisResolvedResult as any)._count ?? 0;
    const lastResolved = (lastResolvedResult as any)._count ?? 0;

    const thisRate = thisTotal > 0 ? (thisResolved / thisTotal) * 100 : 0;
    const lastRate = lastTotal > 0 ? (lastResolved / lastTotal) * 100 : 0;

    return Math.round((thisRate - lastRate) * 100) / 100;
  }

  private async getAgingBuckets(filter?: DashboardFilterInput): Promise<{ label: string; count: number }[]> {
    const dateWhere = this.buildCreatedAtFilter(filter);
    const projectId = filter?.projectId;
    const unresolvedStatuses = await this.prisma.status.findMany({
      where: { name: { notIn: ['Resuelta', 'Cerrada', 'Cancelada', 'Duplicada'] } },
      select: { id: true },
    });
    const unresolvedIds = unresolvedStatuses.map((s) => s.id);

    const where: Record<string, unknown> = { statusId: { in: unresolvedIds }, deletedAt: null, ...dateWhere };
    if (projectId) where.projectId = projectId;

    const incidents = await this.prisma.incident.findMany({
      where,
      select: { createdAt: true },
    });

    const now = new Date();
    const buckets = new Map<string, number>();
    const ranges: { label: string; min: number; max: number }[] = [
      { label: '< 1 día', min: -1, max: 1 },
      { label: '1-3 días', min: 1, max: 3 },
      { label: '3-7 días', min: 3, max: 7 },
      { label: '7-15 días', min: 7, max: 15 },
      { label: '> 15 días', min: 15, max: Infinity },
    ];

    for (const r of ranges) buckets.set(r.label, 0);

    for (const inc of incidents) {
      const days = Math.floor((now.getTime() - inc.createdAt.getTime()) / (1000 * 60 * 60 * 24));
      for (const r of ranges) {
        if (days < r.max) {
          buckets.set(r.label, (buckets.get(r.label) ?? 0) + 1);
          break;
        }
      }
    }

    return ranges.map((r) => ({ label: r.label, count: buckets.get(r.label) ?? 0 }));
  }

  private parseDateFilter(filter?: DashboardFilterInput): { startDate?: Date; endDate?: Date } {
    if (!filter) return {};

    if (filter.startDate || filter.endDate) {
      return {
        startDate: filter.startDate ? new Date(filter.startDate) : undefined,
        endDate: filter.endDate ? new Date(filter.endDate) : undefined,
      };
    }

    if (filter.period) {
      const match = filter.period.match(/(\d+)/);
      if (match) {
        const days = parseInt(match[1], 10);
        const endDate = new Date();
        endDate.setHours(23, 59, 59, 999);
        const startDate = new Date();
        startDate.setDate(startDate.getDate() - days);
        startDate.setHours(0, 0, 0, 0);
        return { startDate, endDate };
      }
    }

    return {};
  }

  private buildCreatedAtFilter(filter?: DashboardFilterInput) {
    const df = this.parseDateFilter(filter);
    if (!df.startDate && !df.endDate) return {};

    const createdAt: { gte?: Date; lte?: Date } = {};
    if (df.startDate) createdAt.gte = df.startDate;
    if (df.endDate) createdAt.lte = df.endDate;
    return { createdAt };
  }
}
