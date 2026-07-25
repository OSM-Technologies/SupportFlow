import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { mkdirSync, readFileSync, unlinkSync, existsSync, writeFileSync } from 'fs';
import { join } from 'path';
import * as crypto from 'crypto';
import type { StorageService } from './storage.interface';
import type { StorageConfig } from '../config/storage.config';

@Injectable()
export class LocalStorageService implements StorageService, OnModuleInit {
  private readonly logger = new Logger(LocalStorageService.name);
  private storagePath: string;

  constructor(private readonly configService: ConfigService) {}

  async onModuleInit() {
    const cfg = this.configService.get<StorageConfig>('storage');
    this.storagePath = cfg?.endpoint ?? join(process.cwd(), 'storage');
    mkdirSync(this.storagePath, { recursive: true });
    this.logger.log(`Local storage initialized at ${this.storagePath}`);
  }

  async upload(buffer: Buffer, key: string, _mimeType: string): Promise<{ key: string }> {
    const dir = join(this.storagePath, ...key.split('/').slice(0, -1));
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(this.storagePath, key), buffer);
    return { key };
  }

  async getSignedUrl(key: string, _expiresInSeconds?: number): Promise<string> {
    return `file:///${join(this.storagePath, key)}`;
  }

  async getObject(key: string): Promise<{ buffer: Buffer; mimeType: string }> {
    const buffer = readFileSync(join(this.storagePath, key));
    const mimeType = this.guessMime(key);
    return { buffer, mimeType };
  }

  async delete(key: string): Promise<void> {
    const filePath = join(this.storagePath, key);
    if (existsSync(filePath)) {
      unlinkSync(filePath);
    }
  }

  async exists(key: string): Promise<boolean> {
    return existsSync(join(this.storagePath, key));
  }

  private guessMime(key: string): string {
    const ext = key.split('.').pop()?.toLowerCase();
    const map: Record<string, string> = {
      jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png',
      gif: 'image/gif', webp: 'image/webp', pdf: 'application/pdf',
      txt: 'text/plain', csv: 'text/csv', json: 'application/json',
      zip: 'application/zip', doc: 'application/msword',
      docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      xls: 'application/vnd.ms-excel',
      xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    };
    return map[ext ?? ''] ?? 'application/octet-stream';
  }
}
