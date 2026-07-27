import {
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../../../infrastructure/prisma/prisma.service';
import { PermissionsService } from '../../permissions/services/permissions.service';
import { LoginDto } from '../dto/login.dto';
import { RefreshTokenDto } from '../dto/refresh-token.dto';
import { TokenResponse } from '../types/auth.types';
import type { AuthConfig } from '../../../infrastructure/config/auth.config';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    private readonly permissionsService: PermissionsService,
  ) {}

  async login(dto: LoginDto): Promise<TokenResponse> {
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email },
      include: { roleRel: true },
    });

    if (!user || !user.isActive) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const isPasswordValid = await bcrypt.compare(dto.password, user.password);
    if (!isPasswordValid) {
      throw new UnauthorizedException('Invalid credentials');
    }

    return this.generateTokens(user.id, user.email, user.roleRel?.name ?? 'USER');
  }

  async refresh(dto: RefreshTokenDto): Promise<TokenResponse> {
    const refreshTokenDoc = await this.prisma.refreshToken.findUnique({
      where: { token: dto.refreshToken },
      include: { user: { include: { roleRel: true } } },
    });

    if (!refreshTokenDoc || refreshTokenDoc.expiresAt < new Date()) {
      if (refreshTokenDoc) {
        await this.prisma.refreshToken.delete({
          where: { id: refreshTokenDoc.id },
        });
      }
      throw new UnauthorizedException('Invalid refresh token');
    }

    await this.prisma.refreshToken.delete({
      where: { id: refreshTokenDoc.id },
    });

    const user = refreshTokenDoc.user;
    if (!user.isActive) {
      throw new UnauthorizedException('User is inactive');
    }

    return this.generateTokens(user.id, user.email, user.roleRel?.name ?? 'USER');
  }

  async logoutAll(userId: string): Promise<void> {
    await this.prisma.refreshToken.deleteMany({
      where: { userId },
    });
  }

  async getProfile(userId: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId }, include: { roleRel: true } });

    if (!user) {
      throw new UnauthorizedException();
    }

    const permissions = await this.permissionsService.getEffectivePermissions(userId);

    return {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.roleRel?.name ?? 'USER',
      roleId: user.roleId,
      isActive: user.isActive,
      mustChangePassword: user.mustChangePassword,
      avatarStorageKey: user.avatarStorageKey,
      createdAt: user.createdAt,
      permissions,
    };
  }

  private async generateTokens(
    userId: string,
    email: string,
    role: string,
  ): Promise<TokenResponse> {
    const permissions = await this.permissionsService.getEffectivePermissions(userId);
    const payload = { sub: userId, email, role, permissions };

    const authCfg = this.configService.get<AuthConfig>('auth');
    const accessToken = await this.jwtService.signAsync(payload);

    const refreshSecret = authCfg?.refreshSecret ?? 'default-refresh-secret';
    const refreshExpiration = authCfg?.refreshExpiration ?? '7d';

    const refreshToken = await this.jwtService.signAsync(payload, {
      secret: refreshSecret,
      expiresIn: Number(this.parseExpirationToMs(refreshExpiration)) / 1000,
    });

    const expiresInMs = this.parseExpirationToMs(refreshExpiration);
    const expiresAt = new Date(Date.now() + expiresInMs);

    await this.prisma.refreshToken.create({
      data: {
        token: refreshToken,
        userId,
        expiresAt,
      },
    });

    const accessExpiration = authCfg?.accessExpiration ?? '15m';
    return {
      accessToken,
      refreshToken,
      expiresIn: this.parseExpirationToMs(accessExpiration) / 1000,
    };
  }

  private parseExpirationToMs(expiration: string): number {
    const match = expiration.match(/^(\d+)(s|m|h|d)$/);
    if (!match) return 604800000;

    const value = parseInt(match[1], 10);
    const unit = match[2];

    switch (unit) {
      case 's':
        return value * 1000;
      case 'm':
        return value * 60 * 1000;
      case 'h':
        return value * 3600 * 1000;
      case 'd':
        return value * 86400 * 1000;
      default:
        return 604800000;
    }
  }
}
