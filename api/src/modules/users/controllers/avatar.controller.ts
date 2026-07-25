import { Controller, Post, UseGuards, UseInterceptors, UploadedFile, Req, BadRequestException } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { FileInterceptor } from '@nestjs/platform-express';
import type { Request } from 'express';
import { PrismaService } from '../../../infrastructure/prisma/prisma.service';
import { createHash } from 'crypto';

@Controller('users')
@UseGuards(AuthGuard('jwt'))
export class AvatarController {
  constructor(private readonly prisma: PrismaService) {}

  @Post('avatar')
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: 5 * 1024 * 1024 } }))
  async upload(@UploadedFile() file: any, @Req() req: Request & { user: { id: string } }) {
    if (!file) throw new BadRequestException('No file provided');
    if (!file.mimetype.startsWith('image/')) throw new BadRequestException('Only image files allowed');

    const hash = createHash('sha256').update(file.buffer).digest('hex').slice(0, 16);
    const ext = file.originalname.split('.').pop() ?? 'png';
    const key = `avatars/${req.user.id}-${hash}.${ext}`;

    await this.prisma.user.update({
      where: { id: req.user.id },
      data: { avatarStorageKey: key },
    });

    return { avatarStorageKey: key };
  }
}
