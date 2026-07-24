import { validateSync } from 'class-validator';
import { plainToInstance } from 'class-transformer';

export function validateConfig<T extends object>(
  cls: new () => T,
  raw: Record<string, unknown>,
): T {
  const validated = plainToInstance(cls, raw, {
    enableImplicitConversion: true,
    exposeDefaultValues: true,
  });

  const errors = validateSync(validated as object, {
    skipMissingProperties: false,
    stopAtFirstError: true,
  });

  if (errors.length > 0) {
    const messages = errors
      .map((e) => Object.values(e.constraints ?? {}).join(', '))
      .join('; ');
    throw new Error(`Configuration validation failed: ${messages}`);
  }

  return validated;
}
