import { NestFactory } from '@nestjs/core';
import { ValidationPipe, Logger } from '@nestjs/common';
import { AuthAppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AuthAppModule);

  app.enableCors({
    origin: ['http://localhost:5173'],
    credentials: true,
  });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: true,
      transformOptions: {
        enableImplicitConversion: true,
      },
    }),
  );

  const port = process.env.PORT ? parseInt(process.env.PORT, 10) : 3001;
  await app.listen(port);
  const logger = new Logger('Bootstrap');
  logger.log(`Auth service running on http://localhost:${port}`);
  logger.log(`GraphQL playground: http://localhost:${port}/graphql`);
}
bootstrap();
