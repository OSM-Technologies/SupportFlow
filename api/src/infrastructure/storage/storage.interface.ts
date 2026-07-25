export const STORAGE_SERVICE = 'STORAGE_SERVICE';

export interface StorageService {
  upload(buffer: Buffer, key: string, mimeType: string): Promise<{ key: string }>;
  getSignedUrl(key: string, expiresInSeconds?: number): Promise<string>;
  getObject(key: string): Promise<{ buffer: Buffer; mimeType: string }>;
  delete(key: string): Promise<void>;
  exists(key: string): Promise<boolean>;
}
