import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../../infrastructure/prisma/prisma.service';

@Injectable()
export class CatalogsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAllCategories() {
    return this.prisma.category.findMany({ orderBy: { order: 'asc' } });
  }

  async createCategory(data: { name: string; description?: string; order?: number }) {
    return this.prisma.category.create({ data: { ...data, order: data.order ?? 0 } });
  }

  async updateCategory(id: string, data: { name?: string; description?: string; order?: number; isActive?: boolean }) {
    const cat = await this.prisma.category.findUnique({ where: { id } });
    if (!cat) throw new NotFoundException('Category not found');
    if (data.isActive === false) {
      const incidentCount = await this.prisma.incident.count({ where: { categoryId: id, deletedAt: null } });
      if (incidentCount > 0) throw new BadRequestException(`Cannot deactivate: ${incidentCount} incidents use this category`);
    }
    return this.prisma.category.update({ where: { id }, data });
  }

  async findAllSubcategories(categoryId?: string) {
    const where: Record<string, unknown> = {};
    if (categoryId) where.categoryId = categoryId;
    return this.prisma.subcategory.findMany({ where, orderBy: { order: 'asc' } });
  }

  async createSubcategory(data: { name: string; categoryId: string; description?: string }) {
    return this.prisma.subcategory.create({ data: { ...data, order: 0 } });
  }

  async updateSubcategory(id: string, data: { name?: string; description?: string; order?: number; isActive?: boolean }) {
    return this.prisma.subcategory.update({ where: { id }, data });
  }

  async findAllPriorities() {
    return this.prisma.priority.findMany({ where: { isActive: true }, orderBy: { order: 'asc' } });
  }

  async createPriority(data: { name: string; description?: string; color?: string; order?: number }) {
    return this.prisma.priority.create({ data: { ...data, order: data.order ?? 0 } });
  }

  async updatePriority(id: string, data: { name?: string; description?: string; color?: string; order?: number; isActive?: boolean }) {
    const p = await this.prisma.priority.findUnique({ where: { id } });
    if (!p) throw new NotFoundException('Priority not found');
    if (data.isActive === false) {
      const count = await this.prisma.incident.count({ where: { priorityId: id, deletedAt: null } });
      if (count > 0) throw new BadRequestException(`Cannot deactivate: ${count} incidents use this priority`);
    }
    return this.prisma.priority.update({ where: { id }, data });
  }

  async findAllStatuses() {
    return this.prisma.status.findMany({ where: { isActive: true }, orderBy: { order: 'asc' }, include: { toTransitions: true } });
  }

  async createStatus(data: { name: string; description?: string; order?: number }) {
    return this.prisma.status.create({ data: { ...data, order: data.order ?? 0 } });
  }

  async updateStatus(id: string, data: { name?: string; description?: string; order?: number; isActive?: boolean }) {
    const s = await this.prisma.status.findUnique({ where: { id } });
    if (!s) throw new NotFoundException('Status not found');
    if (data.isActive === false) {
      const count = await this.prisma.incident.count({ where: { statusId: id, deletedAt: null } });
      if (count > 0) throw new BadRequestException(`Cannot deactivate: ${count} incidents use this status`);
    }
    return this.prisma.status.update({ where: { id }, data });
  }

  async findAllTags() {
    return this.prisma.tag.findMany({ where: { isActive: true }, orderBy: { name: 'asc' } });
  }

  async createTag(data: { name: string; color?: string }) {
    return this.prisma.tag.create({ data });
  }

  async updateTag(id: string, data: { name?: string; color?: string; isActive?: boolean }) {
    return this.prisma.tag.update({ where: { id }, data });
  }
}
