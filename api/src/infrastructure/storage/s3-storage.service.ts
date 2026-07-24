import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
  DeleteObjectCommand,
  HeadObjectCommand,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import type { StorageService } from './storage.interface';
import type { StorageConfig } from '../config/storage.config';

@Injectable()
export class S3StorageService implements StorageService, OnModuleInit {
  private readonly logger = new Logger(S3StorageService.name);
  private client: S3Client;
  private bucket: string;

  constructor(private readonly configService: ConfigService) {}

  onModuleInit() {
    const cfg = this.configService.get<StorageConfig>('storage');
    this.bucket = cfg?.bucket ?? 'supportflow-attachments';

    this.client = new S3Client({
      endpoint: cfg?.endpoint ?? 'http://localhost:3900',
      region: cfg?.region ?? 'garage',
      credentials: {
        accessKeyId: cfg?.accessKey ?? '',
        secretAccessKey: cfg?.secretKey ?? '',
      },
      forcePathStyle: true,
    });

    this.logger.log(`Storage client initialized (endpoint: ${cfg?.endpoint}, bucket: ${this.bucket})`);
  }

  async upload(buffer: Buffer, key: string, mimeType: string): Promise<{ key: string }> {
    const command = new PutObjectCommand({
      Bucket: this.bucket,
      Key: key,
      Body: buffer,
      ContentType: mimeType,
    });

    await this.client.send(command);
    this.logger.log(`File uploaded: ${key}`);
    return { key };
  }

  async getSignedUrl(key: string, expiresInSeconds = 3600): Promise<string> {
    const command = new GetObjectCommand({
      Bucket: this.bucket,
      Key: key,
    });

    return getSignedUrl(this.client, command, { expiresIn: expiresInSeconds });
  }

  async delete(key: string): Promise<void> {
    const command = new DeleteObjectCommand({
      Bucket: this.bucket,
      Key: key,
    });

    await this.client.send(command);
    this.logger.log(`File deleted: ${key}`);
  }

  async exists(key: string): Promise<boolean> {
    try {
      const command = new HeadObjectCommand({
        Bucket: this.bucket,
        Key: key,
      });
      await this.client.send(command);
      return true;
    } catch {
      return false;
    }
  }
}
