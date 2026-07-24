import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../infrastructure/prisma/prisma.service';

export interface PermissionCheck {
  userId: string;
  permissionKey: string;
}

@Injectable()
export class PermissionsService {
  constructor(private readonly prisma: PrismaService) {}

  async evaluate(userId: string, permissionKey: string): Promise<boolean> {
    const now = new Date();

    const permission = await this.prisma.permission.findUnique({
      where: { key: permissionKey },
    });
    if (!permission) return false;

    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user || !user.isActive) return false;

    const overrides = await this.prisma.permissionOverride.findMany({
      where: {
        userId,
        permissionId: permission.id,
        OR: [
          { startsAt: null },
          { startsAt: { lte: now } },
        ],
      },
    });

    for (const override of overrides) {
      if (!this.isOverrideActive(override, now)) continue;

      if (override.effect === 'DENY') return false;
      if (override.effect === 'ALLOW') return true;
    }

    const rolePermission = await this.prisma.rolePermission.findFirst({
      where: {
        role: { name: user.role },
        permissionId: permission.id,
      },
    });

    return !!rolePermission;
  }

  async consumePermission(
    userId: string,
    permissionKey: string,
    resourceType?: string,
    resourceId?: string,
    metadata?: Record<string, unknown>,
  ): Promise<{ allowed: boolean; overrideUsed?: boolean }> {
    const now = new Date();

    const permission = await this.prisma.permission.findUnique({
      where: { key: permissionKey },
    });
    if (!permission) return { allowed: false };

    const overrides = await this.prisma.permissionOverride.findMany({
      where: {
        userId,
        permissionId: permission.id,
        OR: [
          { startsAt: null },
          { startsAt: { lte: now } },
        ],
      },
    });

    let consumingOverride: string | undefined;

    for (const override of overrides) {
      if (!this.isOverrideActive(override, now)) continue;

      if (override.effect === 'DENY') return { allowed: false };
      if (override.effect === 'ALLOW') {
        if (override.maxUses != null && override.currentUses >= (override.maxUses ?? 0)) {
          continue;
        }

        if (override.maxUses != null) {
          await this.prisma.permissionOverride.update({
            where: { id: override.id },
            data: { currentUses: { increment: 1 } },
          });
          consumingOverride = override.id;
        }
        break;
      }
    }

    await this.prisma.permissionUsage.create({
      data: {
        userId,
        permissionId: permission.id,
        overrideId: consumingOverride ?? null,
        resourceType: resourceType ?? null,
        resourceId: resourceId ?? null,
        metadata: metadata ? JSON.parse(JSON.stringify(metadata)) : null,
      },
    });

    return { allowed: true, overrideUsed: !!consumingOverride };
  }

  async getEffectivePermissions(userId: string): Promise<string[]> {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) return [];

    const rolePermissions = await this.prisma.rolePermission.findMany({
      where: { role: { name: user.role } },
      include: { permission: true },
    });

    const allowedFromRole = rolePermissions.map((rp) => rp.permission.key);

    const overrides = await this.prisma.permissionOverride.findMany({
      where: { userId },
      include: { permission: true },
    });

    const effectivePermissions = new Set(allowedFromRole);

    for (const override of overrides) {
      if (!this.isOverrideActive(override, new Date())) continue;
      if (override.effect === 'DENY') {
        effectivePermissions.delete(override.permission.key);
      } else if (override.effect === 'ALLOW') {
        effectivePermissions.add(override.permission.key);
      }
    }

    return Array.from(effectivePermissions);
  }

  private isOverrideActive(
    override: {
      startsAt: Date | null;
      expiresAt: Date | null;
      maxUses: number | null;
      currentUses: number;
    },
    now: Date,
  ): boolean {
    if (override.startsAt && override.startsAt > now) return false;
    if (override.expiresAt && override.expiresAt < now) return false;
    if (override.maxUses != null && override.currentUses >= (override.maxUses ?? 0)) return false;
    return true;
  }
}
