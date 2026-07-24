import { registerAs } from '@nestjs/config';
import { IsString, IsOptional } from 'class-validator';
import { validateConfig } from '../config/validate-config';

class StorageConfigEnv {
  @IsString()
  STORAGE_ENDPOINT: string;

  @IsString()
  @IsOptional()
  STORAGE_REGION?: string;

  @IsString()
  STORAGE_ACCESS_KEY: string;

  @IsString()
  STORAGE_SECRET_KEY: string;

  @IsString()
  STORAGE_BUCKET: string;
}

export const storageConfig = registerAs('storage', () => {
  const env = validateConfig(StorageConfigEnv, {
    STORAGE_ENDPOINT: process.env.STORAGE_ENDPOINT ?? 'http://localhost:3900',
    STORAGE_REGION: process.env.STORAGE_REGION ?? 'garage',
    STORAGE_ACCESS_KEY: process.env.STORAGE_ACCESS_KEY ?? 's3-access-key-dev',
    STORAGE_SECRET_KEY: process.env.STORAGE_SECRET_KEY ?? 's3-secret-key-dev',
    STORAGE_BUCKET: process.env.STORAGE_BUCKET ?? 'supportflow-attachments',
  });

  return {
    endpoint: env.STORAGE_ENDPOINT,
    region: env.STORAGE_REGION ?? 'garage',
    accessKey: env.STORAGE_ACCESS_KEY,
    secretKey: env.STORAGE_SECRET_KEY,
    bucket: env.STORAGE_BUCKET,
  };
});

export type StorageConfig = ReturnType<typeof storageConfig>;
