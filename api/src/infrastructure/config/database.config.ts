import { registerAs } from '@nestjs/config';
import { IsString, MinLength } from 'class-validator';
import { validateConfig } from './validate-config';

class DatabaseConfigEnv {
  @IsString()
  @MinLength(10)
  DATABASE_URL: string;
}

export const databaseConfig = registerAs('database', () => {
  const env = validateConfig(DatabaseConfigEnv, {
    DATABASE_URL: process.env.DATABASE_URL ?? 'mongodb://localhost:27017/supportflow',
  });

  return {
    url: env.DATABASE_URL,
  };
});

export type DatabaseConfig = ReturnType<typeof databaseConfig>;
