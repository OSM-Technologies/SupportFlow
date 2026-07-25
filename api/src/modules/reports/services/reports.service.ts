import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../../infrastructure/prisma/prisma.service';

@Injectable()
export class ReportsService {
  constructor(private readonly prisma: PrismaService) {}

  async getGeneralReport() {
    const [incidents, byStatus, byPriority, byCategory, byTechnician, catalogStatuses, catalogPriorities, catalogCategories] = await Promise.all([
      this.prisma.incident.findMany({
        where: {},
        include: {
          createdBy: { select: { id: true, name: true, email: true } },
          assignedTo: { select: { id: true, name: true, email: true } },
        },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.incident.groupBy({ by: ['statusId'], where: {}, _count: { statusId: true } }),
      this.prisma.incident.groupBy({ by: ['priorityId'], where: {}, _count: { priorityId: true } }),
      this.prisma.incident.groupBy({ by: ['categoryId'], where: {}, _count: { categoryId: true } }),
      this.prisma.incident.groupBy({ by: ['assignedToId'], where: {}, _count: { assignedToId: true } }),
      this.prisma.status.findMany(),
      this.prisma.priority.findMany(),
      this.prisma.category.findMany(),
    ]);

    const statusMap = new Map(catalogStatuses.map(s => [s.id, s.name]));
    const priorityMap = new Map(catalogPriorities.map(p => [p.id, p.name]));
    const categoryMap = new Map(catalogCategories.map(c => [c.id, c.name]));

    const technicianIds = [...new Set(byTechnician.filter(t => t.assignedToId).map(t => t.assignedToId!))];
    const technicians = technicianIds.length > 0
      ? await this.prisma.user.findMany({ where: { id: { in: technicianIds } }, select: { id: true, name: true } })
      : [];
    const technicianMap = new Map(technicians.map(t => [t.id, t.name]));

    const resolutionTimes = incidents
      .filter(i => i.resolvedAt)
      .map(i => (new Date(i.resolvedAt!).getTime() - new Date(i.createdAt).getTime()) / (1000 * 60 * 60));

    return {
      generatedAt: new Date().toISOString(),
      totalIncidents: incidents.length,
      avgResolutionHours: resolutionTimes.length > 0
        ? Math.round((resolutionTimes.reduce((a, b) => a + b, 0) / resolutionTimes.length) * 10) / 10
        : 0,
      resolutionRate: incidents.length > 0
        ? Math.round((incidents.filter(i => i.resolvedAt).length / incidents.length) * 100)
        : 0,
      unassignedCount: incidents.filter(i => !i.assignedToId).length,
      byStatus: byStatus.map(s => ({ name: statusMap.get(s.statusId) ?? s.statusId, count: s._count?.statusId ?? 0 })),
      byPriority: byPriority.map(p => ({ name: priorityMap.get(p.priorityId) ?? p.priorityId, count: p._count?.priorityId ?? 0 })),
      byCategory: byCategory.map(c => ({ name: categoryMap.get(c.categoryId) ?? c.categoryId, count: c._count?.categoryId ?? 0 })),
      byTechnician: byTechnician
        .filter(t => t.assignedToId)
        .map(t => ({ name: technicianMap.get(t.assignedToId!) ?? t.assignedToId, count: t._count.assignedToId })),
      incidents: incidents.map(i => ({
        id: i.id,
        title: i.title,
        status: statusMap.get(i.statusId) ?? i.statusId,
        priority: priorityMap.get(i.priorityId) ?? i.priorityId,
        category: categoryMap.get(i.categoryId) ?? i.categoryId,
        createdBy: i.createdBy?.name ?? 'N/A',
        assignedTo: i.assignedTo?.name ?? 'Sin asignar',
        createdAt: i.createdAt,
        updatedAt: i.updatedAt,
        resolvedAt: i.resolvedAt,
      })),
    };
  }

  async getReportByUser(userId: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId }, include: { roleRel: true } });
    if (!user) throw new NotFoundException('User not found');

    const [incidents, catalogStatuses, catalogPriorities, catalogCategories] = await Promise.all([
      this.prisma.incident.findMany({
        where: { createdById: userId },
        include: { assignedTo: { select: { id: true, name: true } } },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.status.findMany(),
      this.prisma.priority.findMany(),
      this.prisma.category.findMany(),
    ]);

    const statusMap = new Map(catalogStatuses.map(s => [s.id, s.name]));
    const priorityMap = new Map(catalogPriorities.map(p => [p.id, p.name]));
    const categoryMap = new Map(catalogCategories.map(c => [c.id, c.name]));

    const byStatus = incidents.reduce((acc, i) => {
      const name = statusMap.get(i.statusId) ?? i.statusId;
      acc[name] = (acc[name] ?? 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    const byPriority = incidents.reduce((acc, i) => {
      const name = priorityMap.get(i.priorityId) ?? i.priorityId;
      acc[name] = (acc[name] ?? 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    return {
      generatedAt: new Date().toISOString(),
      user: { id: user.id, name: user.name, email: user.email, role: user.roleRel?.name ?? 'USER' },
      totalIncidents: incidents.length,
      resolvedCount: incidents.filter(i => i.resolvedAt).length,
      byStatus: Object.entries(byStatus).map(([name, count]) => ({ name, count })),
      byPriority: Object.entries(byPriority).map(([name, count]) => ({ name, count })),
      incidents: incidents.map(i => ({
        id: i.id,
        title: i.title,
        status: statusMap.get(i.statusId) ?? i.statusId,
        priority: priorityMap.get(i.priorityId) ?? i.priorityId,
        category: categoryMap.get(i.categoryId) ?? i.categoryId,
        assignedTo: i.assignedTo?.name ?? 'Sin asignar',
        createdAt: i.createdAt,
        updatedAt: i.updatedAt,
        resolvedAt: i.resolvedAt,
      })),
    };
  }

  async getReportByTechnician(technicianId: string) {
    const technician = await this.prisma.user.findUnique({ where: { id: technicianId } });
    if (!technician) throw new NotFoundException('Technician not found');

    const [incidents, catalogStatuses, catalogPriorities, catalogCategories] = await Promise.all([
      this.prisma.incident.findMany({
        where: { assignedToId: technicianId },
        include: { createdBy: { select: { id: true, name: true, email: true } } },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.status.findMany(),
      this.prisma.priority.findMany(),
      this.prisma.category.findMany(),
    ]);

    const statusMap = new Map(catalogStatuses.map(s => [s.id, s.name]));
    const priorityMap = new Map(catalogPriorities.map(p => [p.id, p.name]));
    const categoryMap = new Map(catalogCategories.map(c => [c.id, c.name]));

    const byStatus = incidents.reduce((acc, i) => {
      const name = statusMap.get(i.statusId) ?? i.statusId;
      acc[name] = (acc[name] ?? 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    const resolutionTimes = incidents
      .filter(i => i.resolvedAt)
      .map(i => (new Date(i.resolvedAt!).getTime() - new Date(i.createdAt).getTime()) / (1000 * 60 * 60));

    return {
      generatedAt: new Date().toISOString(),
      technician: { id: technician.id, name: technician.name, email: technician.email },
      totalIncidents: incidents.length,
      resolvedCount: incidents.filter(i => i.resolvedAt).length,
      avgResolutionHours: resolutionTimes.length > 0
        ? Math.round((resolutionTimes.reduce((a, b) => a + b, 0) / resolutionTimes.length) * 10) / 10
        : 0,
      byStatus: Object.entries(byStatus).map(([name, count]) => ({ name, count })),
      incidents: incidents.map(i => ({
        id: i.id,
        title: i.title,
        status: statusMap.get(i.statusId) ?? i.statusId,
        priority: priorityMap.get(i.priorityId) ?? i.priorityId,
        category: categoryMap.get(i.categoryId) ?? i.categoryId,
        createdBy: i.createdBy?.name ?? 'N/A',
        createdAt: i.createdAt,
        updatedAt: i.updatedAt,
        resolvedAt: i.resolvedAt,
      })),
    };
  }
}
