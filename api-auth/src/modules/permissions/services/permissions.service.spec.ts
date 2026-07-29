import { Test, TestingModule } from '@nestjs/testing';
import { PermissionsService } from '../services/permissions.service';
import { PrismaService } from '../../../infrastructure/prisma/prisma.service';

describe('PermissionsService', () => {
  let service: PermissionsService;
  let prisma: jest.Mocked<PrismaService>;

  const mockPermission = {
    id: 'perm-1',
    key: 'incidents:read',
    description: 'Read incidents',
    category: 'incidents',
    createdAt: new Date(),
  };

  const mockUser = {
    id: 'user-1',
    email: 'test@test.com',
    name: 'Test',
    role: 'USER',
    isActive: true,
    password: 'x',
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PermissionsService,
        {
          provide: PrismaService,
          useValue: {
            permission: { findUnique: jest.fn() },
            user: { findUnique: jest.fn() },
            permissionOverride: { findMany: jest.fn(), update: jest.fn() },
            rolePermission: { findFirst: jest.fn(), findMany: jest.fn() },
            permissionUsage: { create: jest.fn() },
          },
        },
      ],
    }).compile();

    service = module.get<PermissionsService>(PermissionsService);
    prisma = module.get(PrismaService);
  });

  describe('evaluate', () => {
    it('should return false when permission does not exist', async () => {
      prisma.permission.findUnique.mockResolvedValue(null);
      const result = await service.evaluate('user-1', 'nonexistent');
      expect(result).toBe(false);
    });

    it('should return false when user is inactive', async () => {
      prisma.permission.findUnique.mockResolvedValue(mockPermission);
      prisma.user.findUnique.mockResolvedValue({ ...mockUser, isActive: false });
      const result = await service.evaluate('user-1', 'incidents:read');
      expect(result).toBe(false);
    });

    it('should return true when user has role permission', async () => {
      prisma.permission.findUnique.mockResolvedValue(mockPermission);
      prisma.user.findUnique.mockResolvedValue(mockUser);
      prisma.permissionOverride.findMany.mockResolvedValue([]);
      prisma.rolePermission.findFirst.mockResolvedValue({ id: 'rp-1' });
      const result = await service.evaluate('user-1', 'incidents:read');
      expect(result).toBe(true);
    });

    it('should return false when DENY override is active', async () => {
      prisma.permission.findUnique.mockResolvedValue(mockPermission);
      prisma.user.findUnique.mockResolvedValue(mockUser);
      prisma.permissionOverride.findMany.mockResolvedValue([
        { id: 'ov-1', effect: 'DENY', startsAt: null, expiresAt: null, maxUses: null, currentUses: 0, userId: 'user-1', permissionId: 'perm-1', reason: null, createdAt: new Date(), updatedAt: new Date() },
      ]);
      const result = await service.evaluate('user-1', 'incidents:read');
      expect(result).toBe(false);
    });

    it('should return true when ALLOW override is active even without role', async () => {
      prisma.permission.findUnique.mockResolvedValue(mockPermission);
      prisma.user.findUnique.mockResolvedValue(mockUser);
      prisma.permissionOverride.findMany.mockResolvedValue([
        { id: 'ov-1', effect: 'ALLOW', startsAt: null, expiresAt: null, maxUses: null, currentUses: 0, userId: 'user-1', permissionId: 'perm-1', reason: null, createdAt: new Date(), updatedAt: new Date() },
      ]);
      const result = await service.evaluate('user-1', 'incidents:read');
      expect(result).toBe(true);
    });

    it('should ignore expired overrides', async () => {
      const pastDate = new Date(Date.now() - 86400000);
      prisma.permission.findUnique.mockResolvedValue(mockPermission);
      prisma.user.findUnique.mockResolvedValue(mockUser);
      prisma.permissionOverride.findMany.mockResolvedValue([
        { id: 'ov-1', effect: 'DENY', startsAt: null, expiresAt: pastDate, maxUses: null, currentUses: 0, userId: 'user-1', permissionId: 'perm-1', reason: null, createdAt: new Date(), updatedAt: new Date() },
      ]);
      prisma.rolePermission.findFirst.mockResolvedValue({ id: 'rp-1' });
      const result = await service.evaluate('user-1', 'incidents:read');
      expect(result).toBe(true);
    });
  });

  describe('getEffectivePermissions', () => {
    it('should return permissions from role minus DENY overrides plus ALLOW overrides', async () => {
      const perm2 = { ...mockPermission, id: 'perm-2', key: 'incidents:create' };
      prisma.user.findUnique.mockResolvedValue(mockUser);
      prisma.rolePermission.findMany.mockResolvedValue([
        { id: 'rp-1', roleId: 'r1', permissionId: 'perm-1', permission: mockPermission },
        { id: 'rp-2', roleId: 'r1', permissionId: 'perm-2', permission: perm2 },
      ]);
      prisma.permissionOverride.findMany.mockResolvedValue([
        { id: 'ov-1', effect: 'DENY', startsAt: null, expiresAt: null, maxUses: null, currentUses: 0, userId: 'user-1', permissionId: 'perm-1', reason: null, createdAt: new Date(), updatedAt: new Date(), permission: mockPermission },
        { id: 'ov-2', effect: 'ALLOW', startsAt: null, expiresAt: null, maxUses: null, currentUses: 0, userId: 'user-1', permissionId: 'perm-3', reason: null, createdAt: new Date(), updatedAt: new Date(), permission: { ...mockPermission, id: 'perm-3', key: 'reports:generate' } },
      ]);

      const result = await service.getEffectivePermissions('user-1');
      expect(result).toContain('incidents:create');
      expect(result).not.toContain('incidents:read');
      expect(result).toContain('reports:generate');
    });
  });
});
