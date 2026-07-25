import {
  Controller, Post, Get, Param, UseGuards, UseInterceptors,
  UploadedFile, Req, Res, BadRequestException, NotFoundException, Logger,
  StreamableFile,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { FileInterceptor } from '@nestjs/platform-express';
import type { Response, Request } from 'express';
import { PrismaService } from '../../../infrastructure/prisma/prisma.service';
import type { StorageService } from '../../../infrastructure/storage/storage.interface';
import { STORAGE_SERVICE } from '../../../infrastructure/storage/storage.interface';
import { Inject } from '@nestjs/common';
import { createHash, randomBytes } from 'crypto';

const ALLOWED_MIMES = [
  'image/jpeg', 'image/png', 'image/gif', 'image/webp',
  'application/pdf', 'text/plain', 'text/csv',
  'application/json', 'application/zip',
  'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
];

const MAX_SIZE = 10 * 1024 * 1024;

@Controller('incidents')
@UseGuards(AuthGuard('jwt'))
export class AttachmentsController {
  private readonly logger = new Logger(AttachmentsController.name);
  constructor(
    private readonly prisma: PrismaService,
    @Inject(STORAGE_SERVICE) private readonly storage: StorageService,
  ) {}

  @Post(':incidentId/attachments')
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: MAX_SIZE } }))
  async upload(
    @Param('incidentId') incidentId: string,
    @UploadedFile() file: any,
    @Req() req: Request & { user: { id: string } },
  ) {
    if (!file) throw new BadRequestException('No file provided');

    const incident = await this.prisma.incident.findUnique({
      where: { id: incidentId },
    });
    if (!incident) throw new NotFoundException('Incident not found');

    if (!ALLOWED_MIMES.includes(file.mimetype)) {
      throw new BadRequestException(`File type not allowed: ${file.mimetype}`);
    }

    const hash = createHash('sha256').update(file.buffer).digest('hex').slice(0, 16);
    const ext = file.originalname.split('.').pop() ?? 'bin';
    const storageKey = `incidents/${incidentId}/${Date.now()}-${hash}.${ext}`;

    try {
      await this.storage.upload(file.buffer, storageKey, file.mimetype);
    } catch (err: any) {
      this.logger.warn(`Storage upload failed (file saved as metadata only): ${err.message}`);
    }

    const attachment = await this.prisma.incidentAttachment.create({
      data: {
        incidentId,
        uploadedById: req.user.id,
        originalName: Buffer.from(file.originalname, 'latin1').toString('utf8'),
        storageKey,
        mimeType: file.mimetype,
        sizeBytes: file.size,
      },
    });

    return {
      id: attachment.id,
      originalName: attachment.originalName,
      mimeType: attachment.mimeType,
      sizeBytes: attachment.sizeBytes,
      createdAt: attachment.createdAt,
    };
  }

  @Get(':incidentId/attachments/:attachmentId')
  async download(
    @Param('incidentId') incidentId: string,
    @Param('attachmentId') attachmentId: string,
    @Res({ passthrough: true }) res: Response,
  ) {
    const attachment = await this.prisma.incidentAttachment.findUnique({
      where: { id: attachmentId },
    });

    if (!attachment || attachment.incidentId !== incidentId) {
      throw new NotFoundException('Attachment not found');
    }

    try {
      const { buffer, mimeType } = await this.storage.getObject(attachment.storageKey);
      res.set({
        'Content-Type': mimeType,
        'Content-Disposition': `inline; filename="${encodeURIComponent(attachment.originalName)}"`,
        'Content-Length': String(buffer.length),
      });
      return new StreamableFile(buffer);
    } catch {
      throw new NotFoundException('File content not available');
    }
  }
}
