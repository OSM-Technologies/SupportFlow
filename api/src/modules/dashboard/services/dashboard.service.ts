import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../infrastructure/prisma/prisma.service';

@Injectable()
export class DashboardService {
  constructor(private readonly prisma: PrismaService) {}

  async getMetrics() {
    const [
      totalIncidents,
      byStatus,
      byPriority,
      byCategory,
      byTechnician,
      byMonth,
      userStats,
    ] = await Promise.all([
      this.prisma.incident.count({ where: {} }),
      this.prisma.incident.groupBy({
        by: ['statusId'],
        where: {},
        _count: { statusId: true },
      }),
      this.prisma.incident.groupBy({
        by: ['priorityId'],
        where: {},
        _count: { priorityId: true },
      }),
      this.prisma.incident.groupBy({
        by: ['categoryId'],
        where: {},
        _count: { categoryId: true },
      }),
      this.prisma.incident.groupBy({
        by: ['assignedToId'],
        where: {},
        _count: { assignedToId: true },
      }),
      this.getMonthlyStats(),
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
    const closed = resolved;
    const resolutionRate =
      totalIncidents > 0
        ? ((resolved + closed) / totalIncidents) * 100
        : 0;

    const avgResolutionDays = await this.getAvgResolutionDays();

    return {
      totalIncidents,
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
      avgResolutionDays: Math.round(avgResolutionDays * 100) / 100,
    };
  }

  private async getMonthlyStats() {
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);

    const incidents = await this.prisma.incident.findMany({
      where: { createdAt: { gte: sixMonthsAgo } },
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

  private async getAvgResolutionDays(): Promise<number> {
    const resolvedIds = await this.prisma.status.findMany({
      where: { name: { in: ['Resuelta', 'Cerrada'] } },
      select: { id: true },
    });
    const resolvedIncidents = await this.prisma.incident.findMany({
      where: {
        statusId: { in: resolvedIds.map(s => s.id) },
        deletedAt: null,
      },
      select: { createdAt: true, updatedAt: true },
    });

    if (resolvedIncidents.length === 0) return 0;

    const totalDays = resolvedIncidents.reduce((sum, incident) => {
      const diff = incident.updatedAt.getTime() - incident.createdAt.getTime();
      return sum + diff / (1000 * 60 * 60 * 24);
    }, 0);

    return totalDays / resolvedIncidents.length;
  }

  async getWorkloadBreakdown() {
    const incidents = await this.prisma.incident.findMany({
      where: { deletedAt: null, assignedToId: { not: null } },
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

  async getResolutionByStatus() {
    const incidents = await this.prisma.incident.findMany({
      where: { deletedAt: null, resolvedAt: { not: null } },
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
}
