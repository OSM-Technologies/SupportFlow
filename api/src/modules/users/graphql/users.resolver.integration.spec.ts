import { Test, TestingModule } from '@nestjs/testing';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { UsersResolver } from '../graphql/users.resolver';
import { UsersService } from '../services/users.service';
import { PrismaService } from '../../../infrastructure/prisma/prisma.service';
import { UserRole } from '../enums/user-role.enum';
import { ForbiddenException, NotFoundException } from '@nestjs/common';

jest.mock('bcrypt', () => ({
  hash: jest.fn().mockResolvedValue('hashed-password'),
}));

describe('UsersResolver (integration)', () => {
  let resolver: UsersResolver;

  const mockUser = {
    id: 'user-1',
    email: 'admin@test.com',
    password: 'hashed',
    name: 'Admin',
    role: UserRole.ADMIN,
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const mockPrisma = {
    user: {
      findMany: jest.fn(),
      findUnique: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      count: jest.fn(),
      groupBy: jest.fn(),
    },
    incident: {
      count: jest.fn().mockResolvedValue(0),
    },
    comment: {
      count: jest.fn().mockResolvedValue(0),
    },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UsersResolver,
        UsersService,
        {
          provide: PrismaService,
          useValue: mockPrisma,
        },
        {
          provide: JwtService,
          useValue: { verifyAsync: jest.fn(), signAsync: jest.fn() },
        },
        {
          provide: ConfigService,
          useValue: { get: jest.fn().mockReturnValue('test') },
        },
      ],
    }).compile();

    resolver = module.get<UsersResolver>(UsersResolver);
  });

  describe('updateUser — self-deactivation prevention', () => {
    it('should throw ForbiddenException when admin deactivates themselves', async () => {
      mockPrisma.user.findUnique.mockResolvedValue(mockUser);

      await expect(
        resolver.updateUser(
          'user-1',
          { isActive: false },
          { id: 'user-1' },
        ),
      ).rejects.toThrow(ForbiddenException);
    });

    it('should allow admin to deactivate another user', async () => {
      mockPrisma.user.findUnique.mockResolvedValue({ ...mockUser, id: 'user-2' });
      mockPrisma.user.update.mockResolvedValue({ ...mockUser, id: 'user-2', isActive: false });

      const result = await resolver.updateUser(
        'user-2',
        { isActive: false },
        { id: 'user-1' },
      );

      expect(result.isActive).toBe(false);
    });

    it('should preserve role when only isActive changes', async () => {
      const techUser = { ...mockUser, id: 'tech-1', role: UserRole.TECHNICIAN };
      mockPrisma.user.findUnique.mockResolvedValue(techUser);
      mockPrisma.user.update.mockResolvedValue({ ...techUser, isActive: false });

      const result = await resolver.updateUser(
        'tech-1',
        { isActive: false },
        { id: 'user-1' },
      );

      expect(result.role).toBe(UserRole.TECHNICIAN);
      expect(result.isActive).toBe(false);
    });
  });

  describe('removeUser — self-deletion prevention', () => {
    it('should throw ForbiddenException when admin deletes themselves', async () => {
      mockPrisma.user.findUnique.mockResolvedValue(mockUser);

      await expect(
        resolver.removeUser('user-1', { id: 'user-1' }),
      ).rejects.toThrow(ForbiddenException);
    });

    it('should allow admin to delete another user with no relations', async () => {
      mockPrisma.user.findUnique.mockResolvedValue({ ...mockUser, id: 'other-1' });
      mockPrisma.incident.count.mockResolvedValue(0);
      mockPrisma.comment.count.mockResolvedValue(0);

      const result = await resolver.removeUser('other-1', { id: 'user-1' });

      expect(result.id).toBe('other-1');
    });
  });

  describe('changePassword', () => {
    it('should update password for current user', async () => {
      mockPrisma.user.findUnique.mockResolvedValue(mockUser);
      mockPrisma.user.update.mockResolvedValue(mockUser);

      const result = await resolver.changePassword(
        { currentPassword: 'old', newPassword: 'newpassword' },
        { id: 'user-1' },
      );

      expect(result.id).toBe('user-1');
      expect(mockPrisma.user.update).toHaveBeenCalled();
    });

    it('should throw NotFoundException for non-existent user', async () => {
      mockPrisma.user.findUnique.mockResolvedValue(null);

      await expect(
        resolver.changePassword(
          { currentPassword: 'old', newPassword: 'newpass' },
          { id: 'nonexistent' },
        ),
      ).rejects.toThrow(NotFoundException);
    });
  });
});
