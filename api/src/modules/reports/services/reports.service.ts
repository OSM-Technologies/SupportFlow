import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../infrastructure/prisma/prisma.service';

@Injectable()
export class ReportsService {
  constructor(private readonly prisma: PrismaService) {}

  async getGeneralReport() {
    const [incidents, byStatus, byPriority, byTechnician] = await Promise.all([
      this.prisma.incident.findMany({
        where: { deletedAt: null },
        include: {
          createdBy: { select: { id: true, name: true, email: true } },
          assignedTo: { select: { id: true, name: true, email: true } },
        },
        orderBy: { createdAt: 'desc' },
      }),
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
        by: ['assignedToId'],
        where: { deletedAt: null },
        _count: { assignedToId: true },
      }),
    ]);

    return {
      generatedAt: new Date().toISOString(),
      totalIncidents: incidents.length,
      byStatus: byStatus.map((s) => ({ status: s.status, count: s._count.status })),
      byPriority: byPriority.map((p) => ({ priority: p.priority, count: p._count.priority })),
      byTechnician: byTechnician
        .filter((t) => t.assignedToId)
        .map((t) => ({ technicianId: t.assignedToId, count: t._count.assignedToId })),
      incidents: incidents.map((i) => ({
        id: i.id,
        title: i.title,
        status: i.status,
        priority: i.priority,
        category: i.category,
        createdBy: i.createdBy.name,
        assignedTo: i.assignedTo?.name ?? 'Unassigned',
        createdAt: i.createdAt,
        updatedAt: i.updatedAt,
      })),
    };
  }

  async getReportByUser(userId: string) {
    const [user, incidents] = await Promise.all([
      this.prisma.user.findUnique({ where: { id: userId } }),
      this.prisma.incident.findMany({
        where: { createdById: userId, deletedAt: null },
        orderBy: { createdAt: 'desc' },
      }),
    ]);

    if (!user) {
      throw new Error('User not found');
    }

    return {
      generatedAt: new Date().toISOString(),
      user: { id: user.id, name: user.name, email: user.email, role: user.role },
      totalIncidents: incidents.length,
      incidents: incidents.map((i) => ({
        id: i.id,
        title: i.title,
        status: i.status,
        priority: i.priority,
        category: i.category,
        createdAt: i.createdAt,
        updatedAt: i.updatedAt,
      })),
    };
  }

  async getReportByTechnician(technicianId: string) {
    const [technician, incidents] = await Promise.all([
      this.prisma.user.findUnique({ where: { id: technicianId } }),
      this.prisma.incident.findMany({
        where: { assignedToId: technicianId, deletedAt: null },
        include: {
          createdBy: { select: { id: true, name: true, email: true } },
        },
        orderBy: { createdAt: 'desc' },
      }),
    ]);

    if (!technician) {
      throw new Error('Technician not found');
    }

    const byStatus = incidents.reduce(
      (acc, i) => {
        acc[i.status] = (acc[i.status] ?? 0) + 1;
        return acc;
      },
      {} as Record<string, number>,
    );

    return {
      generatedAt: new Date().toISOString(),
      technician: {
        id: technician.id,
        name: technician.name,
        email: technician.email,
      },
      totalIncidents: incidents.length,
      byStatus: Object.entries(byStatus).map(([status, count]) => ({
        status,
        count,
      })),
      incidents: incidents.map((i) => ({
        id: i.id,
        title: i.title,
        status: i.status,
        priority: i.priority,
        category: i.category,
        createdBy: i.createdBy.name,
        createdAt: i.createdAt,
        updatedAt: i.updatedAt,
      })),
    };
  }
}
