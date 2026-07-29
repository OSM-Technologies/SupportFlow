import { Controller, Post, Get, Param, UseGuards, UseInterceptors, UploadedFile, Req, BadRequestException, Logger, Body, ForbiddenException, NotFoundException } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { FileInterceptor } from '@nestjs/platform-express';
import type { Request } from 'express';
import { PrismaService } from '../../../infrastructure/prisma/prisma.service';
import { RedisPublisherService } from '../../redis/redis-publisher.service';
import { REDIS_CHANNELS } from '../../../common/redis-events';
import { createHash } from 'crypto';

@Controller('users')
export class AvatarController {
  private readonly logger = new Logger(AvatarController.name);
  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisPublisherService,
  ) {}

  @Post('avatar')
  @UseGuards(AuthGuard('jwt'))
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: 5 * 1024 * 1024 } }))
  async upload(
    @UploadedFile() file: any,
    @Req() req: Request & { user: { id: string; role: string } },
    @Body('userId') userId?: string,
  ) {
    if (!file) throw new BadRequestException('No file provided');
    if (!file.mimetype.startsWith('image/')) throw new BadRequestException('Only image files allowed');

    const targetUserId = userId ?? req.user.id;
    if (userId && req.user.role !== 'ADMIN') {
      throw new ForbiddenException('Only admins can set avatar for other users');
    }

    const hash = createHash('sha256').update(file.buffer).digest('hex').slice(0, 16);
    const ext = file.originalname.split('.').pop() ?? 'png';
    const key = `avatars/${targetUserId}-${hash}.${ext}`;

    this.logger.warn(`Avatar storage not configured; key generated: ${key}`);

    await this.prisma.user.update({
      where: { id: targetUserId },
      data: { avatarStorageKey: key },
    });

    await this.redis.publish(REDIS_CHANNELS.USER_UPSERT, {
      id: targetUserId, changes: { avatarStorageKey: key },
    });

    return { avatarStorageKey: key };
  }

  @Get(':userId/avatar')
  async getAvatar(@Param('userId') userId: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user || !user.avatarStorageKey) {
      throw new NotFoundException('Avatar not found');
    }
    throw new NotFoundException('Avatar file not available — storage not configured in auth service');
  }
}
