import { Controller, Post, Get, Param, UseGuards, UseInterceptors, UploadedFile, Req, BadRequestException, Inject, Logger, Body, ForbiddenException, NotFoundException, Res, StreamableFile } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { FileInterceptor } from '@nestjs/platform-express';
import type { Request, Response } from 'express';
import { PrismaService } from '../../../infrastructure/prisma/prisma.service';
import type { StorageService } from '../../../infrastructure/storage/storage.interface';
import { STORAGE_SERVICE } from '../../../infrastructure/storage/storage.interface';
import { createHash } from 'crypto';

@Controller('users')
export class AvatarController {
  private readonly logger = new Logger(AvatarController.name);
  constructor(
    private readonly prisma: PrismaService,
    @Inject(STORAGE_SERVICE) private readonly storage: StorageService,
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

    try {
      await this.storage.upload(file.buffer, key, file.mimetype);
    } catch (err: any) {
      this.logger.warn(`Avatar upload to storage failed: ${err.message}`);
    }

    await this.prisma.user.update({
      where: { id: targetUserId },
      data: { avatarStorageKey: key },
    });

    return { avatarStorageKey: key };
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

    try {
      const { buffer, mimeType } = await this.storage.getObject(user.avatarStorageKey);
      res.set({
        'Content-Type': mimeType,
        'Cache-Control': 'public, max-age=86400',
        'Content-Length': String(buffer.length),
      });
      return new StreamableFile(buffer);
    } catch {
      throw new NotFoundException('Avatar file not available');
    }
  }
}
