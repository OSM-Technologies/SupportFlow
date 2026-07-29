import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../../infrastructure/prisma/prisma.service';
import { UserDTO } from '../types/user-dto.type';

@Injectable()
export class UserCacheService {
  private readonly logger = new Logger(UserCacheService.name);

  constructor(private readonly prisma: PrismaService) {}

  async findById(id: string): Promise<UserDTO | null> {
    const user = await this.prisma.user.findUnique({
      where: { id },
      include: { roleRel: true },
    });
    if (!user) return null;
    return this.mapUser(user);
  }

  async findByIds(ids: string[]): Promise<UserDTO[]> {
    const users = await this.prisma.user.findMany({
      where: { id: { in: ids } },
      include: { roleRel: true },
    });
    return users.map((u) => this.mapUser(u));
  }

  async getTechnicians(): Promise<UserDTO[]> {
    const role = await this.prisma.role.findFirst({ where: { name: 'TECHNICIAN' } });
    if (!role) return [];
    const users = await this.prisma.user.findMany({
      where: { isActive: true, roleId: role.id },
      include: { roleRel: true },
    });
    return users.map((u) => this.mapUser(u));
  }

  async handleUpsert(data: Record<string, unknown>) {
    const id = data.id as string;
    if (!id) return;
    this.logger.debug(`User cache upsert: ${id}`);
  }

  async handleDelete(data: Record<string, unknown>) {
    const id = data.id as string;
    if (!id) return;
    this.logger.debug(`User cache delete: ${id}`);
  }

  private mapUser(user: {
    id: string;
    email: string;
    name: string;
    isActive: boolean;
    createdAt: Date;
    updatedAt: Date;
    roleId: string;
    avatarStorageKey?: string | null;
    roleRel?: { id: string; name: string; description: string } | null;
  }): UserDTO {
    return {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.roleRel?.name ?? 'USER',
      roleId: user.roleId,
      isActive: user.isActive,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
      avatarStorageKey: user.avatarStorageKey,
    };
  }
}
