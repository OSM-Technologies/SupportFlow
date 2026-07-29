import { Injectable, NotFoundException, ConflictException, BadRequestException, ForbiddenException } from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../../../infrastructure/prisma/prisma.service';
import { RedisPublisherService } from '../../redis/redis-publisher.service';
import { REDIS_CHANNELS } from '../../../common/redis-events';
import { CreateUserInput, UpdateUserInput } from '../dto/user.input';

@Injectable()
export class UsersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisPublisherService,
  ) {}

  async findAll(page: number, limit: number, roleName?: string, search?: string) {
    const skip = (page - 1) * limit;
    const where: Record<string, unknown> = {};
    if (roleName) {
      where.roleRel = { name: roleName };
    }
    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { email: { contains: search, mode: 'insensitive' } },
      ];
    }
    const [users, total] = await Promise.all([
      this.prisma.user.findMany({ where, skip, take: limit, orderBy: { createdAt: 'desc' }, include: { roleRel: true } }),
      this.prisma.user.count({ where }),
    ]);
    return { items: users.map((u) => this.mapUser(u)), total, page, limit, totalPages: Math.ceil(total / limit) };
  }

  async findById(id: string) {
    const user = await this.prisma.user.findUnique({ where: { id }, include: { roleRel: true } });
    if (!user) throw new NotFoundException('User not found');
    return this.mapUser(user);
  }

  async findByIds(ids: string[]) {
    const users = await this.prisma.user.findMany({ where: { id: { in: ids } }, include: { roleRel: true } });
    return users.map((u) => this.mapUser(u));
  }

  async findByEmail(email: string) {
    const user = await this.prisma.user.findUnique({ where: { email }, include: { roleRel: true } });
    return user ? this.mapUser(user) : null;
  }

  async create(input: CreateUserInput) {
    const existing = await this.prisma.user.findUnique({ where: { email: input.email } });
    if (existing) throw new ConflictException('Email already exists');
    const hashedPassword = await bcrypt.hash(input.password, 12);
    const user = await this.prisma.user.create({
      data: { email: input.email, password: hashedPassword, name: input.name, roleId: input.roleId, avatarStorageKey: input.avatarStorageKey ?? null },
      include: { roleRel: true },
    });
    const mapped = this.mapUser(user);
    await this.redis.publish(REDIS_CHANNELS.USER_UPSERT, mapped);
    return mapped;
  }

  async update(id: string, input: UpdateUserInput, currentUserId?: string) {
    const user = await this.prisma.user.findUnique({ where: { id } });
    if (!user) throw new NotFoundException('User not found');
    if (currentUserId && id === currentUserId && input.isActive === false)
      throw new ForbiddenException('You cannot deactivate yourself');

    const data: Record<string, unknown> = {};
    if (input.name !== undefined) data.name = input.name;
    if (input.email !== undefined) data.email = input.email;
    if (input.roleId !== undefined) data.roleId = input.roleId;
    if (input.isActive !== undefined) data.isActive = input.isActive;
    if (input.avatarStorageKey !== undefined) data.avatarStorageKey = input.avatarStorageKey;

    const updated = await this.prisma.user.update({ where: { id }, data, include: { roleRel: true } });
    const mapped = this.mapUser(updated);
    await this.redis.publish(REDIS_CHANNELS.USER_UPSERT, mapped);
    return mapped;
  }

  async changePassword(id: string, newPassword: string) {
    const user = await this.prisma.user.findUnique({ where: { id } });
    if (!user) throw new NotFoundException('User not found');
    if (newPassword.length < 6) throw new BadRequestException('Password must be at least 6 characters');
    const hashedPassword = await bcrypt.hash(newPassword, 12);
    const updated = await this.prisma.user.update({
      where: { id }, data: { password: hashedPassword, mustChangePassword: false }, include: { roleRel: true },
    });
    const mapped = this.mapUser(updated);
    await this.redis.publish(REDIS_CHANNELS.USER_UPSERT, { id: updated.id, changes: { mustChangePassword: false } });
    return mapped;
  }

  async remove(id: string, currentUserId?: string) {
    if (currentUserId && id === currentUserId) throw new ForbiddenException('You cannot delete yourself');
    const user = await this.prisma.user.findUnique({ where: { id } });
    if (!user) throw new NotFoundException('User not found');
    const refCount = await this.prisma.refreshToken.count({ where: { userId: id } });
    if (refCount > 0) {
      await this.prisma.refreshToken.deleteMany({ where: { userId: id } });
    }
    await this.prisma.permissionOverride.deleteMany({ where: { userId: id } });
    await this.prisma.permissionUsage.deleteMany({ where: { userId: id } });
    await this.prisma.user.delete({ where: { id } });
    await this.redis.publish(REDIS_CHANNELS.USER_DELETED, { id });
    return this.mapUser(user);
  }

  async getTechnicians() {
    const role = await this.prisma.role.findFirst({ where: { name: 'TECHNICIAN' } });
    const users = await this.prisma.user.findMany({
      where: { isActive: true, roleId: { in: role ? [role.id] : [] } },
      include: { roleRel: true },
    });
    return users.map((u) => this.mapUser(u));
  }

  async getStats() {
    const [total, byRoleId] = await Promise.all([
      this.prisma.user.count(),
      this.prisma.user.groupBy({ by: ['roleId'], _count: { roleId: true } }),
    ]);
    return {
      total,
      byRole: byRoleId.map((r) => ({ roleId: r.roleId, count: r._count?.roleId ?? 0 })),
    };
  }

  private mapUser(user: { id: string; email: string; name: string; isActive: boolean; createdAt: Date; updatedAt: Date; roleId: string; avatarStorageKey?: string | null; roleRel?: { id: string; name: string; description: string } | null }) {
    return {
      id: user.id, email: user.email, name: user.name,
      role: user.roleRel?.name ?? 'USER',
      roleId: user.roleId,
      isActive: user.isActive, createdAt: user.createdAt, updatedAt: user.updatedAt,
      avatarStorageKey: user.avatarStorageKey,
    };
  }
}
