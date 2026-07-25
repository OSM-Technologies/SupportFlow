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
import type { StorageConfig } from '../config/storage.config';
import type { StorageService } from './storage.interface';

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

    if (this.adminToken) {
      const credentials = await this.bootstrapGarage();
      const keyId = credentials?.accessKeyId ?? this.accessKey;
      const secret = credentials?.secretAccessKey ?? this.secretKey;

      this.client = new S3Client({
        endpoint,
        region: cfg?.region ?? 'garage',
        credentials: { accessKeyId: keyId, secretAccessKey: secret },
        forcePathStyle: true,
      });

      this.logger.log(`Storage client initialized (endpoint: ${endpoint}, bucket: ${this.bucket})`);
    } else {
      this.client = new S3Client({
        endpoint,
        region: cfg?.region ?? 'garage',
        credentials: { accessKeyId: this.accessKey, secretAccessKey: this.secretKey },
        forcePathStyle: true,
      });

      this.logger.log(`Storage client initialized (endpoint: ${endpoint}, bucket: ${this.bucket})`);
    }
  }

  private async bootstrapGarage(): Promise<{ accessKeyId: string; secretAccessKey: string } | null> {
    const headers = {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${this.adminToken}`,
    };

    try {
      const statusRes = await fetch(`${this.adminEndpoint}/v1/status`, { headers });
      const status = await statusRes.json() as { node?: string };
      const nodeId = status.node ?? 'garage';

      const layoutRes = await fetch(`${this.adminEndpoint}/v1/layout`, { headers });
      const layout = await layoutRes.json();

      if ((layout as { version: number }).version === 0) {
        this.logger.log('Bootstrapping Garage layout...');

        await fetch(`${this.adminEndpoint}/v1/layout`, {
          method: 'POST',
          headers,
          body: JSON.stringify([{ id: nodeId, zone: 'dc1', capacity: 1000000000, tags: ['garage'] }]),
        });

        await fetch(`${this.adminEndpoint}/v1/layout/apply`, {
          method: 'POST',
          headers,
          body: JSON.stringify({ version: 1 }),
        });

        this.logger.log('Garage layout configured. Waiting for ring to form...');
        await new Promise((r) => setTimeout(r, 5000));
      }
    } catch (err) {
      this.logger.warn(`Garage layout bootstrap skipped: ${(err as Error).message}`);
    }

    let credentials: { accessKeyId: string; secretAccessKey: string } | null = null;

    try {
      const keyRes = await fetch(`${this.adminEndpoint}/v1/key`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ name: this.accessKey }),
      });
      const keyData = await keyRes.json() as { accessKeyId?: string; secretAccessKey?: string };

      credentials = {
        accessKeyId: keyData.accessKeyId ?? this.accessKey,
        secretAccessKey: keyData.secretAccessKey ?? this.secretKey,
      };

      this.logger.log('Garage access keys configured');

      const tempClient = new S3Client({
        endpoint: this.adminEndpoint.replace('3902', '3900'),
        region: 'garage',
        credentials,
        forcePathStyle: true,
      });

      try {
        await tempClient.send(new CreateBucketCommand({ Bucket: this.bucket }));
        this.logger.log(`Bucket '${this.bucket}' created`);
      } catch {
        this.logger.log(`Bucket '${this.bucket}' already exists or creation deferred`);
      }

      await fetch(`${this.adminEndpoint}/v1/bucket/allow`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          bucketId: this.bucket,
          accessKeyId: credentials.accessKeyId,
          permissions: { read: true, write: true },
        }),
      });

      this.logger.log('Garage bucket permissions set');
    } catch (err) {
      this.logger.warn(`Garage key creation skipped: ${(err as Error).message}`);
    }

    return credentials;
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
