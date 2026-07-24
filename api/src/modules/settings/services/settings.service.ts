import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../infrastructure/prisma/prisma.service';

@Injectable()
export class SettingsService {
  constructor(private readonly prisma: PrismaService) {}

  async get(key: string): Promise<string | null> {
    const setting = await this.prisma.systemSetting.findUnique({ where: { key } });
    return setting?.value ?? null;
  }

  async set(key: string, value: string, description?: string): Promise<void> {
    await this.prisma.systemSetting.upsert({
      where: { key },
      update: { value, description },
      create: { key, value, description },
    });
  }

  async getAll(): Promise<{ key: string; value: string; description?: string | null }[]> {
    return this.prisma.systemSetting.findMany();
  }

  async getPermissionUsage(userId?: string, limit = 50) {
    return this.prisma.permissionUsage.findMany({
      where: userId ? { userId } : {},
      orderBy: { consumedAt: 'desc' },
      take: limit,
    });
  }

  async getPermissionOverrides(userId?: string) {
    return this.prisma.permissionOverride.findMany({
      where: userId ? { userId } : {},
      include: { permission: true, user: { select: { id: true, name: true, email: true } } },
      orderBy: { createdAt: 'desc' },
    });
  }
}
