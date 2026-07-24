import { Test, TestingModule } from '@nestjs/testing';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { AuditService } from './audit.service';
import { PrismaService } from '../../infrastructure/prisma/prisma.service';

describe('Audit E2E', () => {
  let service: AuditService;
  let prisma: any;

  const mockLog = {
    id: 'a1', action: 'CREATE', entityType: 'Incident', entityId: 'inc-1',
    oldValue: null, newValue: { title: 'New' }, metadata: null,
    actorId: 'user-1', userId: 'user-1', createdAt: new Date(),
  };

  beforeEach(async () => {
    const mockPrisma = {
      auditLog: {
        create: jest.fn().mockResolvedValue(mockLog),
        findMany: jest.fn().mockResolvedValue([mockLog]),
        count: jest.fn().mockResolvedValue(1),
      },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuditService,
        { provide: PrismaService, useValue: mockPrisma },
        { provide: JwtService, useValue: { verifyAsync: jest.fn(), signAsync: jest.fn().mockResolvedValue('token') } },
        { provide: ConfigService, useValue: { get: jest.fn().mockReturnValue('test') } },
      ],
    }).compile();

    service = module.get<AuditService>(AuditService);
    prisma = module.get(PrismaService);
  });

  it('should log an audit entry', async () => {
    await service.log({
      action: 'CREATE', entityType: 'Incident', entityId: 'inc-1',
      actorId: 'user-1', newValue: { title: 'New Incident' },
    });
    expect(prisma.auditLog.create).toHaveBeenCalled();
  });

  it('should log with oldValue for updates', async () => {
    await service.log({
      action: 'UPDATE', entityType: 'Incident', entityId: 'inc-1',
      actorId: 'user-1', oldValue: { title: 'Old' }, newValue: { title: 'New' },
    });
    expect(prisma.auditLog.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          oldValue: expect.anything(),
          newValue: expect.anything(),
        }),
      }),
    );
  });

  it('should list audit logs', async () => {
    const result = await service.findAll({}, 1, 20);
    expect(result.items).toHaveLength(1);
    expect(result.total).toBe(1);
  });

  it('should filter by entity type', async () => {
    const result = await service.findAll({ entityType: 'Incident' }, 1, 20);
    expect(result.items).toHaveLength(1);
  });

  it('should filter by action', async () => {
    const result = await service.findAll({ action: 'CREATE' }, 1, 20);
    expect(result.items).toHaveLength(1);
  });

  it('should filter by date range', async () => {
    const from = new Date('2026-01-01');
    const to = new Date('2026-12-31');
    const result = await service.findAll({ from, to }, 1, 20);
    expect(result.items).toHaveLength(1);
  });
});
