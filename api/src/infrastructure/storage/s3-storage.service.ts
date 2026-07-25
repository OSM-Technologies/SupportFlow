import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
  DeleteObjectCommand,
  HeadObjectCommand,
  CreateBucketCommand,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import type { StorageService } from './storage.interface';
import type { StorageConfig } from '../config/storage.config';

@Injectable()
export class S3StorageService implements StorageService, OnModuleInit {
  private readonly logger = new Logger(S3StorageService.name);
  private client: S3Client;
  private bucket: string;
  private adminToken: string;
  private adminEndpoint: string;
  private accessKey: string;
  private secretKey: string;

  constructor(private readonly configService: ConfigService) {}

  async onModuleInit() {
    const cfg = this.configService.get<StorageConfig>('storage');
    this.bucket = cfg?.bucket ?? 'supportflow-attachments';
    this.adminToken = cfg?.adminToken ?? '';
    this.accessKey = cfg?.accessKey ?? '';
    this.secretKey = cfg?.secretKey ?? '';

    const endpoint = cfg?.endpoint ?? 'http://localhost:3900';
    this.adminEndpoint = endpoint.replace('3900', '3902');

    this.client = new S3Client({
      endpoint,
      region: cfg?.region ?? 'garage',
      credentials: {
        accessKeyId: this.accessKey,
        secretAccessKey: this.secretKey,
      },
      forcePathStyle: true,
    });

    this.logger.log(`Storage client initialized (endpoint: ${endpoint}, bucket: ${this.bucket})`);

    if (this.adminToken) {
      await this.bootstrapGarage();
    }
  }

  private async bootstrapGarage() {
    const adminApi = (path: string) =>
      fetch(`${this.adminEndpoint}${path}`, {
        method: path.startsWith('/check') ? 'GET' : 'GET',
        headers: { Authorization: `Bearer ${this.adminToken}` },
      });

    try {
      const layoutRes = await fetch(`${this.adminEndpoint}/layout`, {
        method: 'GET',
        headers: { Authorization: `Bearer ${this.adminToken}` },
      });
      const layout = await layoutRes.json();

      if (layout.version === 0) {
        this.logger.log('Bootstrapping Garage layout...');
        const nodeId = (layout as { nodeRoles?: Record<string, unknown> })?.nodeRoles
          ? Object.keys((layout as { nodeRoles: Record<string, unknown> }).nodeRoles)[0]
          : 'garage';

        const assignRes = await fetch(`${this.adminEndpoint}/layout`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${this.adminToken}`,
          },
          body: JSON.stringify({
            node: nodeId,
            zone: 'dc1',
            capacity: 1,
            tags: ['garage'],
          }),
        });
        await assignRes.text();

        const applyRes = await fetch(`${this.adminEndpoint}/layout/apply`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${this.adminToken}`,
          },
          body: JSON.stringify({ version: 1 }),
        });
        await applyRes.text();
        await new Promise((r) => setTimeout(r, 2000));
        this.logger.log('Garage layout configured');
      }
    } catch (err) {
      this.logger.warn(`Garage layout bootstrap skipped: ${(err as Error).message}`);
    }

    try {
      await this.client.send(new CreateBucketCommand({ Bucket: this.bucket }));
      this.logger.log(`Bucket '${this.bucket}' created`);
    } catch {
      this.logger.log(`Bucket '${this.bucket}' already exists or creation deferred`);
    }

    try {
      await fetch(`${this.adminEndpoint}/key?id=${encodeURIComponent(this.accessKey)}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${this.adminToken}`,
        },
        body: JSON.stringify({ name: this.accessKey }),
      });
      await fetch(`${this.adminEndpoint}/key?id=${encodeURIComponent(this.accessKey)}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${this.adminToken}`,
        },
        body: JSON.stringify({ name: this.accessKey, secretKey: this.secretKey }),
      });
      await fetch(`${this.adminEndpoint}/bucket/allow`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${this.adminToken}`,
        },
        body: JSON.stringify({
          bucket: this.bucket,
          accessKeyId: this.accessKey,
          permissions: { read: true, write: true },
        }),
      });
      this.logger.log('Garage access keys created');
    } catch (err) {
      this.logger.warn(`Garage key creation skipped: ${(err as Error).message}`);
    }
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

  async getObject(key: string): Promise<{ buffer: Buffer; mimeType: string }> {
    const command = new GetObjectCommand({
      Bucket: this.bucket,
      Key: key,
    });
    const response = await this.client.send(command);
    const buffer = Buffer.from(await response.Body!.transformToByteArray());
    return { buffer, mimeType: response.ContentType ?? 'application/octet-stream' };
  }
}
