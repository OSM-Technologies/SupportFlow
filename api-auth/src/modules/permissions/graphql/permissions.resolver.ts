import { Resolver, Query, Mutation, Args, Int, ID } from '@nestjs/graphql';
import { UseGuards } from '@nestjs/common';
import { GqlAuthGuard } from '../../../infrastructure/graphql/guards/gql-auth.guard';
import { PermissionGuard } from '../../../infrastructure/graphql/guards/permission.guard';
import { RequirePermission } from '../../../infrastructure/graphql/decorators/permission.decorator';
import { CurrentUser } from '../../../infrastructure/graphql/decorators/current-user.decorator';
import { ObjectType, Field, InputType } from '@nestjs/graphql';
import { IsString, IsOptional, IsInt, IsEnum, IsArray } from 'class-validator';
import { PermissionsService } from '../services/permissions.service';
import { PrismaService } from '../../../infrastructure/prisma/prisma.service';
import { RedisPublisherService } from '../../redis/redis-publisher.service';
import { REDIS_CHANNELS } from '../../../common/redis-events';

@ObjectType('PermissionInfo') class PermissionInfoType {
  @Field(() => ID) id: string; @Field() key: string; @Field() description: string; @Field() category: string;
}

@ObjectType('RoleInfo') class RoleInfoType {
  @Field(() => ID) id: string; @Field() name: string; @Field() description: string; @Field() color: string;
  @Field(() => [PermissionInfoType]) permissions: PermissionInfoType[];
}

@ObjectType('OverrideInfo') class OverrideInfoType {
  @Field(() => ID) id: string; @Field() effect: string; @Field() reason: string;
  @Field({ nullable: true }) startsAt?: Date; @Field({ nullable: true }) expiresAt?: Date;
  @Field({ nullable: true }) maxUses?: number; @Field() currentUses: number;
  @Field() permissionKey: string;
}

@InputType() class OverrideInput {
  @Field() @IsString() permissionId: string;
  @Field() @IsString() @IsEnum(['ALLOW', 'DENY']) effect: string;
  @Field({ nullable: true }) @IsString() @IsOptional() reason?: string;
  @Field({ nullable: true }) @IsOptional() startsAt?: Date;
  @Field({ nullable: true }) @IsOptional() expiresAt?: Date;
  @Field(() => Int, { nullable: true }) @IsInt() @IsOptional() maxUses?: number;
}

@InputType() class RoleInput {
  @Field() @IsString() name: string;
  @Field({ nullable: true }) @IsString() @IsOptional() color?: string;
  @Field({ nullable: true }) @IsString() @IsOptional() description?: string;
  @Field(() => [String]) @IsArray() @IsString({ each: true }) permissionIds: string[];
}

@Resolver()
@UseGuards(GqlAuthGuard, PermissionGuard)
export class PermissionsResolver {
  constructor(
    private readonly service: PermissionsService,
    private readonly prisma: PrismaService,
    private readonly redis: RedisPublisherService,
  ) {}

  @Query(() => [PermissionInfoType], { name: 'permissions' })
  @RequirePermission('roles:read')
  async getPermissions() {
    return this.prisma.permission.findMany({ orderBy: { category: 'asc' } });
  }

  @Query(() => [RoleInfoType], { name: 'roles' })
  @RequirePermission('roles:read')
  async getRoles() {
    const roles = await this.prisma.role.findMany({
      include: { rolePermissions: { include: { permission: true } } },
    });
    return roles.map((r) => ({
      id: r.id, name: r.name, description: r.description, color: r!.color,
      permissions: r.rolePermissions.map((rp) => rp.permission),
    }));
  }

  @Mutation(() => RoleInfoType)
  @RequirePermission('roles:manage')
  async createRole(@Args('input') input: RoleInput) {
    const role = await this.prisma.role.create({
      data: { name: input.name, description: input.description ?? '', color: input.color ?? '#64748b' },
    });
    for (const permId of input.permissionIds) {
      await this.prisma.rolePermission.create({ data: { roleId: role.id, permissionId: permId } });
    }
    await this.redis.publish(REDIS_CHANNELS.ROLE_PERMISSIONS_CHANGED, { roleId: role.id, permissionKeys: input.permissionIds });
    return this.prisma.role.findUnique({ where: { id: role.id }, include: { rolePermissions: { include: { permission: true } } } }).then((r) => ({
      id: r!.id, name: r!.name, description: r!.description, color: r!.color,
      permissions: r!.rolePermissions.map((rp) => rp.permission),
    }));
  }

  @Mutation(() => RoleInfoType)
  @RequirePermission('roles:manage')
  async updateRole(@Args('id') id: string, @Args('input') input: RoleInput) {
    const role = await this.prisma.role.findUnique({ where: { id } });
    if (!role) throw new Error('Role not found');
    

    await this.prisma.role.update({ where: { id }, data: { name: input.name, description: input.description, color: input.color ?? '#64748b' } });
    await this.prisma.rolePermission.deleteMany({ where: { roleId: id } });
    for (const permId of input.permissionIds) {
      await this.prisma.rolePermission.create({ data: { roleId: id, permissionId: permId } });
    }
    await this.redis.publish(REDIS_CHANNELS.ROLE_PERMISSIONS_CHANGED, { roleId: id, permissionKeys: input.permissionIds });
    return this.prisma.role.findUnique({ where: { id }, include: { rolePermissions: { include: { permission: true } } } }).then((r) => ({
      id: r!.id, name: r!.name, description: r!.description, color: r!.color,
      permissions: r!.rolePermissions.map((rp) => rp.permission),
    }));
  }

  @Mutation(() => Boolean)
  @RequirePermission('roles:manage')
  async deleteRole(@Args('id') id: string) {
    const role = await this.prisma.role.findUnique({ where: { id } });
    if (!role) throw new Error('Role not found');
    
    const userCount = await this.prisma.user.count({ where: { roleId: role.id } });
    if (userCount > 0) throw new Error(`Cannot delete: ${userCount} users have this role. Reassign them first.`);
    await this.prisma.rolePermission.deleteMany({ where: { roleId: id } });
    await this.prisma.role.delete({ where: { id } });
    await this.redis.publish(REDIS_CHANNELS.ROLE_PERMISSIONS_CHANGED, { roleId: id, permissionKeys: [], deleted: true });
    return true;
  }

  @Query(() => [OverrideInfoType], { name: 'userOverrides' })
  @RequirePermission('roles:manage')
  async getUserOverrides(@Args('userId') userId: string) {
    const overrides = await this.prisma.permissionOverride.findMany({
      where: { userId },
      include: { permission: true },
    });
    return overrides.map((o) => ({
      id: o.id, effect: o.effect, reason: o.reason ?? '',
      startsAt: o.startsAt, expiresAt: o.expiresAt, maxUses: o.maxUses, currentUses: o.currentUses,
      permissionKey: o.permission.key,
    }));
  }

  @Mutation(() => OverrideInfoType)
  @RequirePermission('roles:manage')
  async createOverride(@Args('userId') userId: string, @Args('input') input: OverrideInput) {
    const override = await this.prisma.permissionOverride.create({
      data: {
        userId, permissionId: input.permissionId, effect: input.effect as any,
        reason: input.reason, startsAt: input.startsAt, expiresAt: input.expiresAt, maxUses: input.maxUses,
      },
      include: { permission: true },
    });
    await this.redis.publish(REDIS_CHANNELS.PERMISSION_OVERRIDE_CHANGED, {
      userId, permissionKey: override.permission.key, effect: override.effect,
      startsAt: override.startsAt, expiresAt: override.expiresAt, maxUses: override.maxUses,
    });
    return {
      id: override.id, effect: override.effect, reason: override.reason ?? '',
      startsAt: override.startsAt, expiresAt: override.expiresAt, maxUses: override.maxUses, currentUses: override.currentUses,
      permissionKey: override.permission.key,
    };
  }

  @Mutation(() => Boolean)
  @RequirePermission('roles:manage')
  async removeOverride(@Args('id') id: string) {
    const override = await this.prisma.permissionOverride.findUnique({ where: { id }, include: { permission: true } });
    if (override) {
      await this.redis.publish(REDIS_CHANNELS.PERMISSION_OVERRIDE_CHANGED, {
        userId: override.userId, permissionKey: override.permission.key, effect: 'REMOVED',
      });
    }
    await this.prisma.permissionOverride.delete({ where: { id } });
    return true;
  }

  @Query(() => [PermissionInfoType], { name: 'userEffectivePermissions' })
  @RequirePermission('roles:read')
  async getUserEffectivePermissions(@Args('userId') userId: string) {
    const keys = await this.service.getEffectivePermissions(userId);
    const permissions = await this.prisma.permission.findMany({ where: { key: { in: keys } } });
    return permissions;
  }

  @Query(() => [String], { name: 'myPermissions' })
  async getMyPermissions(@CurrentUser() user: { id: string }) {
    return this.service.getEffectivePermissions(user.id);
  }
}
