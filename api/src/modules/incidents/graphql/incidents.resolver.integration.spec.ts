import { Test, TestingModule } from '@nestjs/testing';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { IncidentsResolver } from '../graphql/incidents.resolver';
import { IncidentsService } from '../services/incidents.service';
import { UsersLoader } from '../../auth-cache/loaders/users.loader';
import { UserCacheService } from '../../auth-cache/services/user-cache.service';
import { AuthCacheService } from '../../auth-cache/services/auth-cache.service';
import { CommentsLoader } from '../loaders/comments.loader';
import { PrismaService } from '../../../infrastructure/prisma/prisma.service';
import { NotificationsService } from '../../notifications/notifications.service';
import { IncidentStatus, IncidentPriority } from '../enums/incident.enums';

describe('IncidentsResolver (integration)', () => {
  let resolver: IncidentsResolver;

  const mockIncident = {
    id: 'inc-1',
    title: 'Test Incident',
    description: 'Test description text',
    category: 'Software',
    priority: IncidentPriority.MEDIUM,
    status: IncidentStatus.PENDING,
    createdById: 'user-1',
    assignedToId: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    deletedAt: null,
  };

  const mockPrisma = {
    incident: {
      findMany: jest.fn().mockResolvedValue([mockIncident]),
      findUnique: jest.fn().mockResolvedValue(mockIncident),
      findFirst: jest.fn().mockResolvedValue(mockIncident),
      create: jest.fn().mockResolvedValue(mockIncident),
      update: jest.fn().mockResolvedValue(mockIncident),
      count: jest.fn().mockResolvedValue(1),
      groupBy: jest.fn().mockResolvedValue([]),
    },
    comment: {
      findMany: jest.fn().mockResolvedValue([]),
      create: jest.fn().mockResolvedValue({
        id: 'comment-1',
        content: 'test',
        authorId: 'user-1',
        incidentId: 'inc-1',
        createdAt: new Date(),
        updatedAt: new Date(),
      }),
    },
    incidentEvent: {
      create: jest.fn(),
    },
    status: {
      findFirst: jest.fn().mockResolvedValue({ id: 'status-new', name: 'Nuevo' }),
    },
    category: { findUnique: jest.fn().mockResolvedValue({ id: 'cat-1', name: 'Hardware' }) },
    priority: { findUnique: jest.fn().mockResolvedValue({ id: 'prio-1', name: 'Media' }) },
    user: {
      findUnique: jest.fn().mockResolvedValue({
        id: 'user-1',
        email: 'user@test.com',
        name: 'Test User',
        roleId: 'role-u',
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      }),
      findMany: jest.fn().mockResolvedValue([
        {
          id: 'user-1',
          email: 'user@test.com',
          name: 'Test User',
          roleId: 'role-u',
          isActive: true,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ]),
    },
  };

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      providers: [
        IncidentsResolver,
        IncidentsService,
        UsersLoader,
        UserCacheService,
        AuthCacheService,
        CommentsLoader,
        {
          provide: PrismaService,
          useValue: mockPrisma,
        },
        {
          provide: JwtService,
          useValue: {
            verifyAsync: jest.fn().mockResolvedValue({
              sub: 'user-1',
              email: 'user@test.com',
              role: 'USER',
            }),
            signAsync: jest.fn().mockResolvedValue('test-token'),
          },
        },
        {
          provide: ConfigService,
          useValue: {
            get: jest.fn().mockReturnValue('test-secret'),
          },
        },
        {
          provide: NotificationsService,
          useValue: { create: jest.fn().mockResolvedValue({ id: 'notif-1', type: 'TEST', title: 'T', message: 'M', read: false, createdAt: new Date() }) },
        },
      ],
    }).compile();

    resolver = moduleFixture.get<IncidentsResolver>(IncidentsResolver);
  });

  describe('getIncidents', () => {
    it('should return paginated incidents', async () => {
      const result = await resolver.getIncidents(1, 10);
      expect(result.items).toHaveLength(1);
      expect(result.items[0].title).toBe('Test Incident');
      expect(result.total).toBe(1);
    });
  });

  describe('getIncident', () => {
    it('should return incident by id', async () => {
      const result = await resolver.getIncident('inc-1');
      expect(result.id).toBe('inc-1');
    });
  });

  describe('createIncident', () => {
    it('should create an incident', async () => {
      mockPrisma.incident.create.mockResolvedValue({
        ...mockIncident,
        title: 'New Incident',
        description: 'A new test incident description text',
      });

      const result = await resolver.createIncident(
        { title: 'New Incident', description: 'A new test incident description text', categoryId: 'cat-1', priorityId: 'prio-1' },
        { id: 'user-1', email: 'user@test.com', name: 'Test', role: 'USER' },
      );

      expect(result.title).toBe('New Incident');
    });
  });

  describe('addComment', () => {
    it('should add a comment', async () => {
      const result = await resolver.addComment(
        { content: 'Test comment', incidentId: 'inc-1' },
        { id: 'user-1', email: 'user@test.com', name: 'Test', role: 'USER' },
      );

      expect(result.content).toBe('test');
    });
  });

  describe('getCreatedBy (ResolveField)', () => {
    it('should resolve createdBy via loader', async () => {
      const result = await resolver.getCreatedBy(mockIncident as any);
      expect(result).toBeDefined();
      expect(result?.email).toBe('user@test.com');
    });
  });

  describe('getAssignedTo (ResolveField)', () => {
    it('should return null when no assignedToId', async () => {
      const result = await resolver.getAssignedTo(mockIncident as any);
      expect(result).toBeNull();
    });

    it('should resolve assignedTo when present', async () => {
      const assigned = { ...mockIncident, assignedToId: 'tech-1' };
      mockPrisma.user.findMany.mockResolvedValueOnce([
        {
          id: 'tech-1',
          email: 'tech@test.com',
          name: 'Tech',
          roleId: 'role-t',
          isActive: true,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ]);

      const result = await resolver.getAssignedTo(assigned as any);
      expect(result).toBeDefined();
      expect(result?.email).toBe('tech@test.com');
    });
  });
});
