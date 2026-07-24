import { Test, TestingModule } from '@nestjs/testing';
import {
  NotFoundException,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';
import { IncidentsService } from '../services/incidents.service';
import { PrismaService } from '../../../infrastructure/prisma/prisma.service';
import { IncidentStatus, IncidentPriority } from '../enums/incident.enums';
import { UserRole } from '../../users/enums/user-role.enum';

describe('IncidentsService', () => {
  let service: IncidentsService;
  let prisma: jest.Mocked<PrismaService>;

  const mockIncident = {
    id: 'inc-1',
    title: 'Test Incident',
    description: 'Test description for incident',
    category: 'Software',
    priority: IncidentPriority.MEDIUM,
    status: IncidentStatus.PENDING,
    createdById: 'user-1',
    assignedToId: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    deletedAt: null,
  };

  const mockUser = {
    id: 'user-1',
    email: 'user@test.com',
    password: 'hashed',
    name: 'Test User',
    role: UserRole.USER,
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const mockTechnician = {
    id: 'tech-1',
    email: 'tech@test.com',
    password: 'hashed',
    name: 'Test Tech',
    role: UserRole.TECHNICIAN,
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        IncidentsService,
        {
          provide: PrismaService,
          useValue: {
            incident: {
              findMany: jest.fn(),
              findUnique: jest.fn(),
              findFirst: jest.fn(),
              create: jest.fn(),
              update: jest.fn(),
              delete: jest.fn(),
              count: jest.fn(),
              groupBy: jest.fn(),
            },
            comment: {
              findMany: jest.fn(),
              create: jest.fn(),
              count: jest.fn(),
            },
            incidentEvent: {
              create: jest.fn(),
            },
            user: {
              findUnique: jest.fn(),
            },
          },
        },
      ],
    }).compile();

    service = module.get<IncidentsService>(IncidentsService);
    prisma = module.get(PrismaService);
  });

  describe('findAll', () => {
    it('should return paginated incidents with soft delete filter', async () => {
      prisma.incident.findMany.mockResolvedValue([mockIncident]);
      prisma.incident.count.mockResolvedValue(1);

      const result = await service.findAll(1, 10);

      expect(result.items).toHaveLength(1);
      expect(result.total).toBe(1);
      const findManyArgs = prisma.incident.findMany.mock.calls[0][0] as Record<string, unknown>;
      expect((findManyArgs.where as Record<string, unknown>).deletedAt).toBeNull();
    });
  });

  describe('findById', () => {
    it('should return incident by id with soft delete filter', async () => {
      prisma.incident.findFirst.mockResolvedValue(mockIncident);

      const result = await service.findById('inc-1');

      expect(result.id).toBe('inc-1');
      const findFirstArgs = prisma.incident.findFirst.mock.calls[0][0] as Record<string, unknown>;
      const where = findFirstArgs.where as Record<string, unknown>;
      expect(where.id).toBe('inc-1');
      expect(where.deletedAt).toBeNull();
    });

    it('should throw NotFoundException when not found', async () => {
      prisma.incident.findFirst.mockResolvedValue(null);

      await expect(service.findById('nonexistent')).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('create', () => {
    it('should create an incident', async () => {
      prisma.incident.create.mockResolvedValue(mockIncident);

      const result = await service.create(
        { title: 'New', description: 'Description text here', category: 'Hardware' },
        'user-1',
      );

      expect(result.title).toBe('Test Incident');
      expect(prisma.incident.create).toHaveBeenCalledWith({
        data: {
          title: 'New',
          description: 'Description text here',
          category: 'Hardware',
          priority: undefined,
          createdById: 'user-1',
          categoryId: null,
          subcategoryId: null,
          priorityId: null,
        },
      });
    });
  });

  describe('update', () => {
    it('should allow owner to update own incident', async () => {
      prisma.incident.findUnique.mockResolvedValue(mockIncident);
      prisma.incident.update.mockResolvedValue({ ...mockIncident, title: 'Updated' });

      const result = await service.update(
        'inc-1',
        { title: 'Updated' },
        'user-1',
        'USER',
      );

      expect(result.title).toBe('Updated');
    });

    it('should throw ForbiddenException if USER tries to update non-owned incident', async () => {
      prisma.incident.findUnique.mockResolvedValue(mockIncident);

      await expect(
        service.update('inc-1', { title: 'Updated' }, 'other-user', 'USER'),
      ).rejects.toThrow(ForbiddenException);
    });

    it('should throw ForbiddenException if USER tries to update non-pending incident', async () => {
      prisma.incident.findUnique.mockResolvedValue({
        ...mockIncident,
        status: IncidentStatus.IN_PROGRESS,
      });

      await expect(
        service.update('inc-1', { title: 'Updated' }, 'user-1', 'USER'),
      ).rejects.toThrow(ForbiddenException);
    });

    it('should throw ForbiddenException if USER tries to change assignedToId', async () => {
      prisma.incident.findUnique.mockResolvedValue(mockIncident);
      prisma.incident.update.mockResolvedValue(mockIncident);

      await expect(
        service.update(
          'inc-1',
          { assignedToId: 'tech-1' },
          'user-1',
          'USER',
        ),
      ).rejects.toThrow(ForbiddenException);
    });

    it('should allow TECHNICIAN to update assignedToId', async () => {
      prisma.incident.findUnique.mockResolvedValue(mockIncident);
      prisma.incident.update.mockResolvedValue({
        ...mockIncident,
        assignedToId: 'tech-1',
      });

      const result = await service.update(
        'inc-1',
        { assignedToId: 'tech-1' },
        'tech-1',
        'TECHNICIAN',
      );

      expect(result.assignedToId).toBe('tech-1');
    });
  });

  describe('updateStatus', () => {
    it('should update status and auto-assign when setting IN_PROGRESS', async () => {
      prisma.incident.findUnique.mockResolvedValue(mockIncident);
      prisma.incident.update.mockResolvedValue({
        ...mockIncident,
        status: IncidentStatus.IN_PROGRESS,
        assignedToId: 'tech-1',
      });

      const result = await service.updateStatus(
        'inc-1',
        IncidentStatus.IN_PROGRESS,
        'tech-1',
      );

      expect(result.status).toBe(IncidentStatus.IN_PROGRESS);
      expect(result.assignedToId).toBe('tech-1');
    });
  });

  describe('assign', () => {
    it('should assign incident to a valid technician', async () => {
      prisma.incident.findUnique.mockResolvedValue(mockIncident);
      prisma.user.findUnique.mockResolvedValue(mockTechnician);
      prisma.incident.update.mockResolvedValue({
        ...mockIncident,
        assignedToId: 'tech-1',
        status: IncidentStatus.IN_PROGRESS,
      });

      const result = await service.assign('inc-1', 'tech-1');

      expect(result.assignedToId).toBe('tech-1');
    });

    it('should throw BadRequestException if user is not a technician', async () => {
      prisma.incident.findUnique.mockResolvedValue(mockIncident);
      prisma.user.findUnique.mockResolvedValue(mockUser);

      await expect(service.assign('inc-1', 'user-1')).rejects.toThrow(
        BadRequestException,
      );
    });

    it('should throw BadRequestException if technician not found', async () => {
      prisma.incident.findUnique.mockResolvedValue(mockIncident);
      prisma.user.findUnique.mockResolvedValue(null);

      await expect(service.assign('inc-1', 'nonexistent')).rejects.toThrow(
        BadRequestException,
      );
    });

    it('should throw BadRequestException if technician is inactive', async () => {
      prisma.incident.findUnique.mockResolvedValue(mockIncident);
      prisma.user.findUnique.mockResolvedValue({
        ...mockTechnician,
        isActive: false,
      });

      await expect(service.assign('inc-1', 'tech-1')).rejects.toThrow(
        BadRequestException,
      );
    });
  });

  describe('remove', () => {
    it('should soft delete incident (set deletedAt)', async () => {
      prisma.incident.findUnique.mockResolvedValue(mockIncident);
      const softDeleted = { ...mockIncident, deletedAt: new Date() };
      prisma.incident.update.mockResolvedValue(softDeleted);

      const result = await service.remove('inc-1');

      expect(result.deletedAt).toBeTruthy();
      expect(prisma.incident.update).toHaveBeenCalledWith({
        where: { id: 'inc-1' },
        data: { deletedAt: expect.any(Date) as Date },
      });
    });

    it('should throw NotFoundException when incident not found', async () => {
      prisma.incident.findUnique.mockResolvedValue(null);

      await expect(service.remove('nonexistent')).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('addComment', () => {
    it('should add a comment to an incident', async () => {
      prisma.incident.findUnique.mockResolvedValue(mockIncident);
      prisma.comment.create.mockResolvedValue({
        id: 'comment-1',
        content: 'Test comment',
        authorId: 'user-1',
        incidentId: 'inc-1',
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      const result = await service.addComment(
        { content: 'Test comment', incidentId: 'inc-1' },
        'user-1',
      );

      expect(result.content).toBe('Test comment');
    });
  });
});
