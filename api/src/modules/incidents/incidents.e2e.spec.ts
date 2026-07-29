import { Test, TestingModule } from '@nestjs/testing';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { IncidentsResolver } from './graphql/incidents.resolver';
import { IncidentsService } from './services/incidents.service';
import { UsersLoader } from '../../auth-cache/loaders/users.loader';
import { UserCacheService } from '../../auth-cache/services/user-cache.service';
import { AuthCacheService } from '../../auth-cache/services/auth-cache.service';
import { CommentsLoader } from './loaders/comments.loader';
import { PrismaService } from '../../infrastructure/prisma/prisma.service';
import { NotificationsService } from '../notifications/notifications.service';

describe('Incidents E2E Lifecycle (resolver)', () => {
  let resolver: IncidentsResolver;
  let prisma: any;

  const mockIncident = {
    id: 'inc-1', title: 'Test Incident', description: 'Test desc',
    categoryId: 'cat-1', priorityId: 'prio-1', statusId: 'status-new',
    createdById: 'user-1', assignedToId: null, subcategoryId: null,
    createdAt: new Date(), updatedAt: new Date(),
    deletedAt: null, resolvedAt: null, closedAt: null,
  };

  beforeEach(async () => {
    const mockPrisma = {
      incident: {
        findMany: jest.fn().mockResolvedValue([mockIncident]),
        findUnique: jest.fn().mockResolvedValue(mockIncident),
        findFirst: jest.fn().mockResolvedValue(mockIncident),
        create: jest.fn().mockResolvedValue(mockIncident),
        update: jest.fn().mockResolvedValue(mockIncident),
        delete: jest.fn().mockResolvedValue(mockIncident),
        count: jest.fn().mockResolvedValue(10),
        groupBy: jest.fn().mockResolvedValue([]),
      },
      comment: {
        findMany: jest.fn().mockResolvedValue([]),
        create: jest.fn().mockResolvedValue({ id: 'c1', content: 'test', authorId: 'u1', incidentId: 'inc-1', createdAt: new Date(), updatedAt: new Date() }),
        count: jest.fn().mockResolvedValue(0),
      },
      incidentEvent: { create: jest.fn() },
      status: { findFirst: jest.fn().mockResolvedValue({ id: 'status-new', name: 'Nuevo' }) },
      category: { findUnique: jest.fn().mockResolvedValue({ id: 'cat-1', name: 'Hardware' }) },
      priority: { findUnique: jest.fn().mockResolvedValue({ id: 'prio-1', name: 'Media' }) },
      user: {
        findUnique: jest.fn().mockResolvedValue({ id: 'user-1', email: 'a@b.com', name: 'User', roleId: 'role-u', isActive: true, createdAt: new Date(), updatedAt: new Date() }),
        findMany: jest.fn().mockResolvedValue([{ id: 'user-1', email: 'a@b.com', name: 'User', roleId: 'role-u', isActive: true, createdAt: new Date(), updatedAt: new Date() }]),
        count: jest.fn().mockResolvedValue(1),
      },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        IncidentsResolver, IncidentsService, UsersLoader, UserCacheService, AuthCacheService, CommentsLoader,
        { provide: PrismaService, useValue: mockPrisma },
        { provide: JwtService, useValue: { verifyAsync: jest.fn(), signAsync: jest.fn().mockResolvedValue('token') } },
        { provide: ConfigService, useValue: { get: jest.fn().mockReturnValue('test') } },
        { provide: NotificationsService, useValue: { create: jest.fn().mockResolvedValue({ id: 'n1', type: 'TEST', title: 'T', message: 'M', read: false, createdAt: new Date() }) } },
      ],
    }).compile();

    resolver = module.get<IncidentsResolver>(IncidentsResolver);
    prisma = module.get(PrismaService);
  });

  it('should list incidents (paginated)', async () => {
    const result = await resolver.getIncidents(1, 10);
    expect(result.items).toHaveLength(1);
    expect(result.total).toBe(10);
    expect(result.page).toBe(1);
    expect(result.limit).toBe(10);
    expect(result.totalPages).toBe(1);
  });

  it('should get incident by ID', async () => {
    const result = await resolver.getIncident('inc-1');
    expect(result).toBeDefined();
    expect(result.id).toBe('inc-1');
  });

  it('should create an incident', async () => {
    const result = await resolver.createIncident(
      { title: 'New Incident', description: 'Description text for testing creation', categoryId: 'cat-1', priorityId: 'prio-1' },
      { id: 'user-1', email: 'a@b.com', name: 'User', role: 'USER' },
    );
    expect(result.title).toBe('Test Incident');
    expect(prisma.incident.create).toHaveBeenCalled();
  });

  it('should update incident', async () => {
    const result = await resolver.updateIncident(
      'inc-1', { title: 'Updated' },
      { id: 'user-1', email: 'a@b.com', name: 'User', role: 'TECHNICIAN' },
    );
    expect(result).toBeDefined();
  });

  it('should add comment', async () => {
    const result = await resolver.addComment(
      { content: 'Test comment', incidentId: 'inc-1' },
      { id: 'user-1', email: 'a@b.com', name: 'User', role: 'USER' },
    );
    expect(result.content).toBe('test');
    expect(result.incidentId).toBe('inc-1');
  });

  it('should soft delete incident', async () => {
    const result = await resolver.removeIncident('inc-1');
    expect(result).toBeDefined();
  });

  it('should filter incidents by statusId', async () => {
    prisma.incident.findMany.mockResolvedValue([mockIncident]);
    prisma.incident.count.mockResolvedValue(1);
    const result = await resolver.getIncidents(1, 10, { statusId: 'status-in-progress' });
    expect(result.items).toHaveLength(1);
    expect(result.total).toBe(1);
  });

  it('should sort incidents by title', async () => {
    prisma.incident.findMany.mockResolvedValue([mockIncident]);
    prisma.incident.count.mockResolvedValue(1);
    const result = await resolver.getIncidents(1, 10, undefined, { field: 'title', direction: 'asc' });
    expect(result.items).toHaveLength(1);
  });

  it('should return empty items when no incidents', async () => {
    prisma.incident.findMany.mockResolvedValue([]);
    prisma.incident.count.mockResolvedValue(0);
    const result = await resolver.getIncidents(1, 10);
    expect(result.items).toEqual([]);
    expect(result.total).toBe(0);
    expect(result.totalPages).toBe(0);
  });

  it('should resolve createdBy via DataLoader', async () => {
    const result = await resolver.getCreatedBy(mockIncident);
    expect(result).toBeDefined();
    expect(result?.id).toBe('user-1');
  });

  it('should return null assignedTo when no assignment', async () => {
    const result = await resolver.getAssignedTo(mockIncident);
    expect(result).toBeNull();
  });

  it('should create incident with categoryId and priorityId (no validation of existence)', async () => {
    const result = await resolver.createIncident(
      { title: 'Test', description: 'Description for test validation', categoryId: 'invalid-cat', priorityId: 'invalid-prio' },
      { id: 'user-1', email: 'a@b.com', name: 'User', role: 'USER' },
    );
    expect(result).toBeDefined();
    // BUG DETECTED: categoryId and priorityId are not validated to exist in the catalog.
    // An incident can be created with non-existent catalog IDs.
    expect(prisma.incident.create).toHaveBeenCalled();
  });
});
