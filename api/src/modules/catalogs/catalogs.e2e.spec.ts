import { Test, TestingModule } from '@nestjs/testing';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { CatalogsResolver } from './graphql/catalogs.resolver';
import { CatalogsService } from './services/catalogs.service';
import { PrismaService } from '../../infrastructure/prisma/prisma.service';
import { NotFoundException, BadRequestException } from '@nestjs/common';

describe('Catalogs E2E (resolver)', () => {
  let resolver: CatalogsResolver;
  let prisma: any;

  const mockCategory = { id: 'cat-1', name: 'Hardware', description: 'Hardware issues', isActive: true, order: 0, createdAt: new Date(), updatedAt: new Date() };
  const mockPriority = { id: 'prio-1', name: 'Alta', description: 'High', order: 2, isActive: true, responseTimeTarget: 30, createdAt: new Date(), updatedAt: new Date() };
  const mockStatus = { id: 'st-1', name: 'Nuevo', description: 'New', order: 0, isActive: true, toTransitions: [], createdAt: new Date(), updatedAt: new Date() };
  const mockTag = { id: 'tag-1', name: 'Urgente', color: '#ef4444', isActive: true, createdAt: new Date(), updatedAt: new Date() };

  beforeEach(async () => {
    const mockPrisma = {
      category: {
        findMany: jest.fn().mockResolvedValue([mockCategory]),
        findUnique: jest.fn().mockResolvedValue(mockCategory),
        create: jest.fn().mockResolvedValue(mockCategory),
        update: jest.fn().mockResolvedValue(mockCategory),
      },
      subcategory: {
        findMany: jest.fn().mockResolvedValue([]),
        create: jest.fn().mockResolvedValue({ id: 'sub-1', name: 'Sub', categoryId: 'cat-1', isActive: true, order: 0 }),
        update: jest.fn().mockResolvedValue({}),
      },
      priority: {
        findMany: jest.fn().mockResolvedValue([mockPriority]),
        findUnique: jest.fn().mockResolvedValue(mockPriority),
        create: jest.fn().mockResolvedValue(mockPriority),
        update: jest.fn().mockResolvedValue(mockPriority),
      },
      status: {
        findMany: jest.fn().mockResolvedValue([mockStatus]),
        findUnique: jest.fn().mockResolvedValue(mockStatus),
        create: jest.fn().mockResolvedValue(mockStatus),
        update: jest.fn().mockResolvedValue(mockStatus),
      },
      tag: {
        findMany: jest.fn().mockResolvedValue([mockTag]),
        findUnique: jest.fn().mockResolvedValue(mockTag),
        create: jest.fn().mockResolvedValue(mockTag),
        update: jest.fn().mockResolvedValue(mockTag),
      },
      incident: {
        count: jest.fn().mockResolvedValue(0),
      },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CatalogsResolver, CatalogsService,
        { provide: PrismaService, useValue: mockPrisma },
        { provide: JwtService, useValue: { verifyAsync: jest.fn(), signAsync: jest.fn().mockResolvedValue('token') } },
        { provide: ConfigService, useValue: { get: jest.fn().mockReturnValue('test') } },
      ],
    }).compile();

    resolver = module.get<CatalogsResolver>(CatalogsResolver);
    prisma = module.get(PrismaService);
  });

  describe('Categories', () => {
    it('should list categories', async () => {
      const result = await resolver.getCategories();
      expect(result).toHaveLength(1);
      expect(result[0].name).toBe('Hardware');
    });

    it('should create a category', async () => {
      const result = await resolver.createCategory({ name: 'Software', description: 'Software issues' });
      expect(result.name).toBe('Hardware');
    });

    it('should update a category', async () => {
      const result = await resolver.updateCategory('cat-1', { name: 'Updated' });
      expect(result.name).toBe('Hardware');
    });

    it('should prevent deactivating category with incidents', async () => {
      prisma.incident.count.mockResolvedValue(5);
      await expect(
        resolver.updateCategory('cat-1', { isActive: false }),
      ).rejects.toThrow(BadRequestException);
    });

    it('should allow deactivating category with no incidents', async () => {
      prisma.incident.count.mockResolvedValue(0);
      prisma.category.findUnique.mockResolvedValue(mockCategory);
      await resolver.updateCategory('cat-1', { isActive: false });
      expect(prisma.category.update).toHaveBeenCalled();
    });
  });

  describe('Priorities', () => {
    it('should list priorities', async () => {
      const result = await resolver.getPriorities();
      expect(result).toHaveLength(1);
    });

    it('should create a priority', async () => {
      const result = await resolver.createPriority({ name: 'Baja', order: 0 });
      expect(result).toBeDefined();
    });

    it('should update a priority', async () => {
      const result = await resolver.updatePriority('prio-1', { name: 'Actualizada' });
      expect(result).toBeDefined();
    });
  });

  describe('Statuses', () => {
    it('should list statuses', async () => {
      const result = await resolver.getStatuses();
      expect(result).toHaveLength(1);
    });

    it('should create a status', async () => {
      const result = await resolver.createStatus({ name: 'En Revision', order: 5 });
      expect(result).toBeDefined();
    });
  });

  describe('Tags', () => {
    it('should list tags', async () => {
      const result = await resolver.getTags();
      expect(result).toHaveLength(1);
    });

    it('should create a tag', async () => {
      const result = await resolver.createTag({ name: 'Bug', color: '#ff0000' });
      expect(result).toBeDefined();
    });

    it('should update a tag', async () => {
      const result = await resolver.updateTag('tag-1', { name: 'Actualizado' });
      expect(result).toBeDefined();
    });
  });
});
