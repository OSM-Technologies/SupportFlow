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
      this.prisma.incident.groupBy({
        by: ['assignedToId'],
        where: { deletedAt: null },
        _count: { assignedToId: true },
      }),
      this.getMonthlyStats(),
      this.getUserStats(),
    ]);

    const resolved = byStatus.find((s) => s.status === 'RESOLVED')?._count.status ?? 0;
    const closed = byStatus.find((s) => s.status === 'CLOSED')?._count.status ?? 0;
    const resolutionRate =
      totalIncidents > 0
        ? ((resolved + closed) / totalIncidents) * 100
        : 0;

    const avgResolutionDays = await this.getAvgResolutionDays();

    return {
      totalIncidents,
      byStatus: byStatus.map((s) => ({
        status: s.status,
        count: s._count.status,
      })),
      byPriority: byPriority.map((p) => ({
        priority: p.priority,
        count: p._count.priority,
      })),
      byCategory: byCategory.map((c) => ({
        category: c.category,
        count: c._count.category,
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
      where: { createdAt: { gte: sixMonthsAgo }, deletedAt: null },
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
    const [total, byRole] = await Promise.all([
      this.prisma.user.count(),
      this.prisma.user.groupBy({
        by: ['role'],
        _count: { role: true },
      }),
    ]);

    return {
      total,
      byRole: byRole.map((r) => ({
        role: r.role,
        count: r._count.role,
      })),
    };
  }

  private async getAvgResolutionDays(): Promise<number> {
    const resolvedIncidents = await this.prisma.incident.findMany({
      where: {
        status: { in: ['RESOLVED', 'CLOSED'] },
        deletedAt: null,
      },
      select: {
        createdAt: true,
        updatedAt: true,
      },
    });

    if (resolvedIncidents.length === 0) return 0;

    const totalDays = resolvedIncidents.reduce((sum, incident) => {
      const diff = incident.updatedAt.getTime() - incident.createdAt.getTime();
      return sum + diff / (1000 * 60 * 60 * 24);
    }, 0);

    return totalDays / resolvedIncidents.length;
  }
}
