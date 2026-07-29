import { registerAs } from '@nestjs/config';
import { IsString, IsOptional } from 'class-validator';
import { validateConfig } from '../config/validate-config';

class StorageConfigEnv {
  @IsString()
  @IsOptional()
  STORAGE_ENDPOINT?: string;

  @IsString()
  @IsOptional()
  S3_ENDPOINT?: string;

  @IsString()
  @IsOptional()
  STORAGE_REGION?: string;

  @IsString()
  @IsOptional()
  S3_REGION?: string;

  @IsString()
  @IsOptional()
  STORAGE_ACCESS_KEY?: string;

  @IsString()
  @IsOptional()
  S3_ACCESS_KEY?: string;

  @IsString()
  @IsOptional()
  STORAGE_SECRET_KEY?: string;

  @IsString()
  @IsOptional()
  S3_SECRET_KEY?: string;

  @IsString()
  @IsOptional()
  STORAGE_BUCKET?: string;

  @IsString()
  @IsOptional()
  S3_BUCKET?: string;

  @IsString()
  @IsOptional()
  STORAGE_ADMIN_TOKEN?: string;
}

export const storageConfig = registerAs('storage', () => {
  const endpoint = process.env.S3_ENDPOINT || process.env.STORAGE_ENDPOINT || '';
  const region = process.env.S3_REGION || process.env.STORAGE_REGION || 'us-east-1';
  const accessKey = process.env.S3_ACCESS_KEY || process.env.STORAGE_ACCESS_KEY || '';
  const secretKey = process.env.S3_SECRET_KEY || process.env.STORAGE_SECRET_KEY || '';
  const bucket = process.env.S3_BUCKET || process.env.STORAGE_BUCKET || 'supportflow';
  const adminToken = process.env.STORAGE_ADMIN_TOKEN || '';

  return { endpoint, region, accessKey, secretKey, bucket, adminToken };
});

export type StorageConfig = ReturnType<typeof storageConfig>;
