import { registerAs } from '@nestjs/config';
import { IsNumber, IsOptional, Min, Max } from 'class-validator';
import { validateConfig } from './validate-config';

class AppConfigEnv {
  @IsOptional()
  @IsNumber()
  @Min(1)
  @Max(65535)
  PORT?: number;
}

export const appConfig = registerAs('app', () => {
  const env = validateConfig(AppConfigEnv, {
    PORT: parseInt(process.env.PORT ?? '3000', 10),
  });

  return {
    port: env.PORT ?? 3000,
  };
});

export type AppConfig = ReturnType<typeof appConfig>;
