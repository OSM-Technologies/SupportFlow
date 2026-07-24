import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../../infrastructure/prisma/prisma.service';
import { Prisma } from '@prisma/client';

@Injectable()
export class CatalogsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAllCategories(isActive?: boolean) {
    const where: Prisma.CategoryWhereInput = {};
    if (isActive !== undefined) where.isActive = isActive;
    return this.prisma.category.findMany({ where, orderBy: { order: 'asc' } });
  }

  async findCategoryById(id: string) {
    const cat = await this.prisma.category.findUnique({ where: { id } });
    if (!cat) throw new NotFoundException('Category not found');
    return cat;
  }

  async createCategory(data: { name: string; description?: string; order?: number }) {
    return this.prisma.category.create({ data });
  }

  async updateCategory(id: string, data: { name?: string; description?: string; order?: number; isActive?: boolean }) {
    await this.findCategoryById(id);
    return this.prisma.category.update({ where: { id }, data });
  }

  async findAllSubcategories(categoryId?: string, isActive?: boolean) {
    const where: Prisma.SubcategoryWhereInput = {};
    if (categoryId) where.categoryId = categoryId;
    if (isActive !== undefined) where.isActive = isActive;
    return this.prisma.subcategory.findMany({ where, orderBy: { order: 'asc' } });
  }

  async createSubcategory(data: { name: string; categoryId: string; description?: string; order?: number }) {
    return this.prisma.subcategory.create({ data });
  }

  async updateSubcategory(id: string, data: { name?: string; description?: string; order?: number; isActive?: boolean }) {
    return this.prisma.subcategory.update({ where: { id }, data });
  }

  async findAllPriorities() {
    return this.prisma.priority.findMany({ where: { isActive: true }, orderBy: { order: 'asc' } });
  }

  async findAllStatuses() {
    return this.prisma.status.findMany({
      where: { isActive: true },
      include: { toTransitions: true },
      orderBy: { order: 'asc' },
    });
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
