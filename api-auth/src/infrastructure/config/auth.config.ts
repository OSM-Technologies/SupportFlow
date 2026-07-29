import { registerAs } from '@nestjs/config';
import { IsString, MinLength } from 'class-validator';
import { validateConfig } from './validate-config';

class AuthConfigEnv {
  @IsString()
  @MinLength(16)
  JWT_ACCESS_SECRET: string;

  @IsString()
  @MinLength(16)
  JWT_REFRESH_SECRET: string;

  @IsString()
  JWT_ACCESS_EXPIRATION?: string;

  @IsString()
  JWT_REFRESH_EXPIRATION?: string;
}

export const authConfig = registerAs('auth', () => {
  const env = validateConfig(AuthConfigEnv, {
    JWT_ACCESS_SECRET: process.env.JWT_ACCESS_SECRET ?? 'default-dev-access-secret-min-16',
    JWT_REFRESH_SECRET: process.env.JWT_REFRESH_SECRET ?? 'default-dev-refresh-secret-min-16',
    JWT_ACCESS_EXPIRATION: process.env.JWT_ACCESS_EXPIRATION ?? '15m',
    JWT_REFRESH_EXPIRATION: process.env.JWT_REFRESH_EXPIRATION ?? '7d',
  });

  return {
    accessSecret: env.JWT_ACCESS_SECRET,
    refreshSecret: env.JWT_REFRESH_SECRET,
    accessExpiration: env.JWT_ACCESS_EXPIRATION ?? '15m',
    refreshExpiration: env.JWT_REFRESH_EXPIRATION ?? '7d',
  };
});

export type AuthConfig = ReturnType<typeof authConfig>;
