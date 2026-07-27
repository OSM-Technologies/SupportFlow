import { Test, TestingModule } from '@nestjs/testing';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { PermissionsResolver } from './graphql/permissions.resolver';
import { PermissionsService } from './services/permissions.service';
import { PrismaService } from '../../infrastructure/prisma/prisma.service';

describe('Permissions & Roles E2E (resolver)', () => {
  let resolver: PermissionsResolver;
  let prisma: any;

  const mockPerm = { id: 'perm-1', key: 'incidents:read', description: 'Read incidents', category: 'incidents', createdAt: new Date() };
  const mockRole = { id: 'role-1', name: 'CUSTOM', description: 'Custom role', color: '#808080' };

  const mockRoleWithPerms = {
    id: 'role-1', name: 'CUSTOM', description: 'Custom role', color: '#808080',
    rolePermissions: [{ permission: mockPerm }],
  };

  beforeEach(async () => {
    const mockPrisma = {
      permission: {
        findMany: jest.fn().mockResolvedValue([mockPerm]),
        findUnique: jest.fn().mockResolvedValue(mockPerm),
      },
      role: {
        findMany: jest.fn().mockResolvedValue([{
          ...mockRoleWithPerms,
          rolePermissions: [{ permission: mockPerm }],
        }]),
        findUnique: jest.fn().mockResolvedValue(mockRoleWithPerms),
        create: jest.fn().mockResolvedValue(mockRole),
        update: jest.fn().mockResolvedValue(mockRole),
        delete: jest.fn().mockResolvedValue(mockRole),
      },
      rolePermission: {
        findMany: jest.fn().mockResolvedValue([{ ...mockRole, rolePermissions: [{ permission: mockPerm }] }]),
        findFirst: jest.fn().mockResolvedValue(null),
        create: jest.fn().mockResolvedValue({}),
        deleteMany: jest.fn().mockResolvedValue({ count: 0 }),
      },
      permissionOverride: {
        findMany: jest.fn().mockResolvedValue([]),
        create: jest.fn().mockResolvedValue({
          id: 'ov-1', effect: 'ALLOW', reason: 'test',
          permission: { key: 'incidents:read' },
          startsAt: null, expiresAt: null, maxUses: null, currentUses: 0,
        }),
        delete: jest.fn().mockResolvedValue({}),
      },
      user: {
        findUnique: jest.fn().mockResolvedValue({
          id: 'user-1', email: 'a@b.com', name: 'User', roleId: 'role-user', isActive: true,
          roleRel: { name: 'USER' },
          createdAt: new Date(), updatedAt: new Date(),
        }),
        count: jest.fn().mockResolvedValue(0),
      },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PermissionsResolver, PermissionsService,
        { provide: PrismaService, useValue: mockPrisma },
        { provide: JwtService, useValue: { verifyAsync: jest.fn(), signAsync: jest.fn().mockResolvedValue('token') } },
        { provide: ConfigService, useValue: { get: jest.fn().mockReturnValue('test') } },
      ],
    }).compile();

    resolver = module.get<PermissionsResolver>(PermissionsResolver);
    prisma = module.get(PrismaService);
  });

  describe('Permissions', () => {
    it('should list permissions', async () => {
      const result = await resolver.getPermissions();
      expect(result).toHaveLength(1);
      expect(result[0].key).toBe('incidents:read');
    });
  });

  describe('Roles', () => {
    it('should list roles with permissions', async () => {
      const result = await resolver.getRoles();
      expect(result).toHaveLength(1);
      expect(result[0].name).toBe('CUSTOM');
    });

    it('should create a role', async () => {
      const result = await resolver.createRole({ name: 'CUSTOM2', description: 'Test', permissionIds: ['perm-1'] });
      expect(result.name).toBe('CUSTOM');
    });

    it('should update a role', async () => {
      const result = await resolver.updateRole('role-1', { name: 'UPDATED', description: 'Updated', permissionIds: ['perm-1'] });
      expect(result.name).toBe('CUSTOM');
    });

    it('should delete a role with no users', async () => {
      prisma.user.count.mockResolvedValue(0);
      const result = await resolver.deleteRole('role-1');
      expect(result).toBe(true);
    });

    it('should prevent deleting role with users', async () => {
      prisma.user.count.mockResolvedValue(5);
      await expect(resolver.deleteRole('role-1')).rejects.toThrow();
    });
  });

  describe('Overrides', () => {
    it('should list user overrides', async () => {
      const result = await resolver.getUserOverrides('user-1');
      expect(result).toEqual([]);
    });

    it('should create an override', async () => {
      const result = await resolver.createOverride('user-1', {
        permissionId: 'perm-1', effect: 'ALLOW', reason: 'test reason',
        startsAt: undefined, expiresAt: undefined, maxUses: undefined,
      });
      expect(result.effect).toBe('ALLOW');
      expect(result.permissionKey).toBe('incidents:read');
    });

    it('should remove an override', async () => {
      const result = await resolver.removeOverride('ov-1');
      expect(result).toBe(true);
    });
  });

  describe('Effective Permissions', () => {
    it('should get user effective permissions', async () => {
      prisma.rolePermission.findMany.mockResolvedValue([
        { permission: { key: 'incidents:read', id: 'p1' } },
      ]);
      const result = await resolver.getUserEffectivePermissions('user-1');
      expect(result).toBeDefined();
    });
  });
});
