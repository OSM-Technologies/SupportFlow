import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../../infrastructure/prisma/prisma.service';

@Injectable()
export class AuthCacheService {
  private readonly logger = new Logger(AuthCacheService.name);

  constructor(private readonly prisma: PrismaService) {}

  async evaluate(userId: string, permissionKey: string): Promise<boolean> {
    const now = new Date();

    const permission = await this.prisma.permission.findUnique({ where: { key: permissionKey } });
    if (!permission) return false;

    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user || !user.isActive) return false;

    const overrides = await this.prisma.permissionOverride.findMany({
      where: {
        userId,
        permissionId: permission.id,
        OR: [{ startsAt: null }, { startsAt: { lte: now } }],
      },
    });

    for (const override of overrides) {
      if (!this.isOverrideActive(override, now)) continue;
      if (override.effect === 'DENY') return false;
      if (override.effect === 'ALLOW') return true;
    }

    const rolePermission = await this.prisma.rolePermission.findFirst({
      where: { roleId: user.roleId, permissionId: permission.id },
    });
    return !!rolePermission;
  }

  async getEffectivePermissions(userId: string): Promise<string[]> {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) return [];

    const rolePermissions = await this.prisma.rolePermission.findMany({
      where: { roleId: user.roleId },
      include: { permission: true },
    });
    const allowedFromRole = rolePermissions.map((rp) => rp.permission.key);

    const overrides = await this.prisma.permissionOverride.findMany({
      where: { userId },
      include: { permission: true },
    });
    const effective = new Set(allowedFromRole);

    for (const override of overrides) {
      if (!this.isOverrideActive(override, new Date())) continue;
      if (override.effect === 'DENY') effective.delete(override.permission.key);
      else if (override.effect === 'ALLOW') effective.add(override.permission.key);
    }
    return Array.from(effective);
  }

  async handleRolePermissionsChanged(data: Record<string, unknown>) {
    const roleId = data.roleId as string;
    if (!roleId) return;
    if (data.deleted) {
      const users = await this.prisma.user.findMany({ where: { roleId } });
      for (const user of users) {
        this.logger.debug(`Invalidating permissions for user ${user.id} due to role deletion`);
      }
      return;
    }
    this.logger.debug(`Role ${roleId} permissions changed`);
  }

  async handleOverrideChanged(data: Record<string, unknown>) {
    const userId = data.userId as string;
    if (!userId) return;
    this.logger.debug(`Override changed for user ${userId}: ${JSON.stringify(data)}`);
  }

  private isOverrideActive(
    override: { startsAt: Date | null; expiresAt: Date | null; maxUses: number | null; currentUses: number },
    now: Date,
  ): boolean {
    if (override.startsAt && override.startsAt > now) return false;
    if (override.expiresAt && override.expiresAt < now) return false;
    if (override.maxUses != null && override.currentUses >= override.maxUses) return false;
    return true;
  }
}
