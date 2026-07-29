import { Controller, Post, Get, Param, UseGuards, UseInterceptors, UploadedFile, Req, BadRequestException, Logger, Body, ForbiddenException, NotFoundException, Res, StreamableFile } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { FileInterceptor } from '@nestjs/platform-express';
import type { Request, Response } from 'express';
import { createWriteStream, existsSync, mkdirSync, createReadStream } from 'fs';
import { join } from 'path';
import { PrismaService } from '../../../infrastructure/prisma/prisma.service';
import { RedisPublisherService } from '../../redis/redis-publisher.service';
import { REDIS_CHANNELS } from '../../../common/redis-events';
import { createHash } from 'crypto';

const AVATAR_DIR = process.env.AVATAR_STORAGE_DIR || '/data/avatars';

@Controller('users')
export class AvatarController {
  private readonly logger = new Logger(AvatarController.name);
  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisPublisherService,
  ) {
    if (!existsSync(AVATAR_DIR)) mkdirSync(AVATAR_DIR, { recursive: true });
  }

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
    const fileName = `${targetUserId}-${hash}.${ext}`;
    const filePath = join(AVATAR_DIR, fileName);

    await new Promise<void>((resolve, reject) => {
      const ws = createWriteStream(filePath);
      ws.on('finish', () => resolve());
      ws.on('error', reject);
      ws.end(file.buffer);
    });

    this.logger.log(`Avatar saved: ${filePath}`);

    await this.prisma.user.update({
      where: { id: targetUserId },
      data: { avatarStorageKey: fileName },
    });

    await this.redis.publish(REDIS_CHANNELS.USER_UPSERT, {
      id: targetUserId, changes: { avatarStorageKey: fileName },
    });

    return { avatarStorageKey: fileName };
  }

  @Get(':userId/avatar')
  async getAvatar(
    @Param('userId') userId: string,
    @Res({ passthrough: true }) res: Response,
  ) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user || !user.avatarStorageKey) {
      throw new NotFoundException('Avatar not found');
    }

    const filePath = join(AVATAR_DIR, user.avatarStorageKey);
    if (!existsSync(filePath)) {
      throw new NotFoundException('Avatar file not found');
    }

    const ext = user.avatarStorageKey.split('.').pop()?.toLowerCase() ?? 'png';
    const mimeTypes: Record<string, string> = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp' };
    const mimeType = mimeTypes[ext] ?? 'application/octet-stream';

    res.set({ 'Content-Type': mimeType, 'Cache-Control': 'public, max-age=86400' });
    return new StreamableFile(createReadStream(filePath));
  }
}
