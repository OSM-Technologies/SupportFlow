import { Test, TestingModule } from '@nestjs/testing';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { NotificationsResolver } from './graphql/notifications.resolver';
import { NotificationsService } from './notifications.service';
import { PrismaService } from '../../infrastructure/prisma/prisma.service';

describe('Notifications E2E', () => {
  let resolver: NotificationsResolver;
  let prisma: any;

  const mockNotif = {
    id: 'n1', type: 'STATUS_CHANGED', title: 'Test', message: 'msg',
    read: false, userId: 'user-1', createdAt: new Date(),
  };

  beforeEach(async () => {
    const mockPrisma = {
      notification: {
        findMany: jest.fn().mockResolvedValue([mockNotif]),
        count: jest.fn().mockResolvedValue(1),
        updateMany: jest.fn().mockResolvedValue({ count: 1 }),
      },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        NotificationsResolver, NotificationsService,
        { provide: PrismaService, useValue: mockPrisma },
        { provide: JwtService, useValue: { verifyAsync: jest.fn(), signAsync: jest.fn().mockResolvedValue('token') } },
        { provide: ConfigService, useValue: { get: jest.fn().mockReturnValue('test') } },
      ],
    }).compile();

    resolver = module.get<NotificationsResolver>(NotificationsResolver);
    prisma = module.get(PrismaService);
  });

  it('should get my notifications', async () => {
    const result = await resolver.getMyNotifications({ id: 'user-1' });
    expect(result).toHaveLength(1);
    expect(result[0].type).toBe('STATUS_CHANGED');
  });

  it('should get unread count', async () => {
    const result = await resolver.getUnreadCount({ id: 'user-1' });
    expect(result).toBe(1);
  });

  it('should mark notification as read', async () => {
    const result = await resolver.markNotificationRead('n1', { id: 'user-1' });
    expect(result).toBe(true);
  });

  it('should mark all notifications as read', async () => {
    const result = await resolver.markAllNotificationsRead({ id: 'user-1' });
    expect(result).toBe(true);
  });

  it('should return empty when no notifications', async () => {
    prisma.notification.findMany.mockResolvedValue([]);
    prisma.notification.count.mockResolvedValue(0);
    const result = await resolver.getMyNotifications({ id: 'user-1' });
    expect(result).toEqual([]);
  });
});
