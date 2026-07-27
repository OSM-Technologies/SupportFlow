import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../../infrastructure/prisma/prisma.service';

@Injectable()
export class ProjectsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(userRole: string, userId: string) {
    if (userRole === 'ADMIN') {
      return this.prisma.project.findMany({
        where: { isActive: true },
        orderBy: { createdAt: 'desc' },
        include: { userProjects: { include: { user: true } } },
      });
    }
    const ups = await this.prisma.userProject.findMany({
      where: { userId },
      include: { project: { include: { userProjects: { include: { user: true } } } } },
    });
    return ups.map((up) => up.project);
  }

  async findMyProjects(userId: string) {
    const ups = await this.prisma.userProject.findMany({
      where: { userId },
      include: { project: { include: { userProjects: { include: { user: true } } } } },
    });
    return ups.map((up) => up.project);
  }

  async findById(id: string) {
    const project = await this.prisma.project.findUnique({
      where: { id },
      include: { userProjects: { include: { user: true } } },
    });
    if (!project) throw new NotFoundException('Project not found');
    return project;
  }

  async create(data: { name: string; description?: string }) {
    return this.prisma.project.create({
      data,
      include: { userProjects: { include: { user: true } } },
    });
  }

  async update(id: string, data: { name?: string; description?: string; isActive?: boolean }) {
    const project = await this.prisma.project.findUnique({ where: { id } });
    if (!project) throw new NotFoundException('Project not found');

    if (data.isActive === false) {
      const count = await this.prisma.incident.count({
        where: { projectId: id, deletedAt: null },
      });
      if (count > 0)
        throw new BadRequestException(
          `No se puede desactivar: ${count} incidencias asociadas`,
        );
    }

    return this.prisma.project.update({
      where: { id },
      data,
      include: { userProjects: { include: { user: true } } },
    });
  }

  async remove(id: string) {
    const project = await this.prisma.project.findUnique({ where: { id } });
    if (!project) throw new NotFoundException('Project not found');

    const count = await this.prisma.incident.count({
      where: { projectId: id, deletedAt: null },
    });
    if (count > 0)
      throw new BadRequestException(
        `No se puede eliminar: ${count} incidencias asociadas. Desactivelo en su lugar.`,
      );

    await this.prisma.userProject.deleteMany({ where: { projectId: id } });
    return this.prisma.project.delete({ where: { id } });
  }

  async assignUser(projectId: string, userId: string) {
    const project = await this.prisma.project.findUnique({ where: { id: projectId } });
    if (!project) throw new NotFoundException('Project not found');

    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundException('User not found');

    const existing = await this.prisma.userProject.findUnique({
      where: { userId_projectId: { userId, projectId } },
    });
    if (!existing) {
      await this.prisma.userProject.create({ data: { userId, projectId } });
    }

    return this.findById(projectId);
  }

  async removeUser(projectId: string, userId: string) {
    const project = await this.prisma.project.findUnique({ where: { id: projectId } });
    if (!project) throw new NotFoundException('Project not found');

    await this.prisma.userProject.deleteMany({ where: { userId, projectId } });
    return this.findById(projectId);
  }
}
