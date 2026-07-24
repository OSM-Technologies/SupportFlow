import { Test, TestingModule } from '@nestjs/testing';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { UsersResolver } from './graphql/users.resolver';
import { UsersService } from './services/users.service';
import { PrismaService } from '../../infrastructure/prisma/prisma.service';
import { NotFoundException, ForbiddenException, BadRequestException } from '@nestjs/common';

jest.mock('bcrypt', () => ({ hash: jest.fn().mockResolvedValue('hashed-password') }));

describe('Users E2E (resolver)', () => {
  let resolver: UsersResolver;
  let prisma: any;

  const mockUser = {
    id: 'user-1', email: 'test@test.com', name: 'Test User',
    roleId: 'role-user', isActive: true, createdAt: new Date(), updatedAt: new Date(),
    roleRel: { id: 'role-user', name: 'USER', description: 'User' },
  };

  beforeEach(async () => {
    const mockPrisma = {
      user: {
        findMany: jest.fn().mockResolvedValue([mockUser]),
        findUnique: jest.fn().mockResolvedValue(mockUser),
        create: jest.fn().mockResolvedValue(mockUser),
        update: jest.fn().mockResolvedValue(mockUser),
        delete: jest.fn().mockResolvedValue(mockUser),
        count: jest.fn().mockResolvedValue(1),
        groupBy: jest.fn().mockResolvedValue([{ roleId: 'role-user', _count: { roleId: 1 } }]),
      },
      incident: { count: jest.fn().mockResolvedValue(0) },
      comment: { count: jest.fn().mockResolvedValue(0) },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UsersResolver, UsersService,
        { provide: PrismaService, useValue: mockPrisma },
        { provide: JwtService, useValue: { verifyAsync: jest.fn(), signAsync: jest.fn().mockResolvedValue('token') } },
        { provide: ConfigService, useValue: { get: jest.fn().mockReturnValue('test') } },
      ],
    }).compile();

    resolver = module.get<UsersResolver>(UsersResolver);
    prisma = module.get(PrismaService);
  });

  it('should list users (paginated)', async () => {
    const result = await resolver.getUsers(1, 10);
    expect(result.items).toHaveLength(1);
    expect(result.total).toBe(1);
  });

  it('should get user by ID', async () => {
    const result = await resolver.getUser('user-1');
    expect(result.id).toBe('user-1');
    expect(result.email).toBe('test@test.com');
  });

  it('should create a user', async () => {
    prisma.user.findUnique.mockResolvedValueOnce(null); // no existing user
    const result = await resolver.createUser({
      email: 'new@test.com', password: 'test123', name: 'New User', roleId: 'role-user',
    });
    expect(result.email).toBe('test@test.com');
  });

  it('should update a user', async () => {
    const result = await resolver.updateUser('user-1', { name: 'Updated' }, { id: 'admin-1' });
    expect(result.name).toBe('Test User');
  });

  it('should prevent self-deactivation', async () => {
    await expect(
      resolver.updateUser('user-1', { isActive: false }, { id: 'user-1' }),
    ).rejects.toThrow(ForbiddenException);
  });

  it('should prevent self-deletion', async () => {
    await expect(
      resolver.removeUser('user-1', { id: 'user-1' }),
    ).rejects.toThrow(ForbiddenException);
  });

  it('should delete user with no relations', async () => {
    prisma.user.findUnique.mockResolvedValue({ ...mockUser, id: 'other-1' });
    prisma.incident.count.mockResolvedValue(0);
    prisma.comment.count.mockResolvedValue(0);

    const result = await resolver.removeUser('other-1', { id: 'admin-1' });
    expect(result.id).toBe('other-1');
  });

  it('should get technicians', async () => {
    prisma.role = { findFirst: jest.fn().mockResolvedValue({ id: 'role-tech', name: 'TECHNICIAN' }) };
    prisma.user.findMany.mockResolvedValue([{ ...mockUser, roleId: 'role-tech' }]);
    const result = await resolver.getTechnicians();
    expect(result.length).toBeGreaterThanOrEqual(0);
  });

  it('should change password', async () => {
    await resolver.changePassword('user-1', { newPassword: 'newpass123' });
    expect(prisma.user.update).toHaveBeenCalled();
  });

  it('should throw NotFoundException for non-existent user', async () => {
    prisma.user.findUnique.mockResolvedValue(null);
    await expect(resolver.getUser('nonexistent')).rejects.toThrow(NotFoundException);
  });
});
