import 'dotenv/config';
import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule);
  app.setGlobalPrefix('api');
  app.useGlobalPipes(
    new ValidationPipe({
      transform: true,
      whitelist: true,
      forbidNonWhitelisted: true,
      forbidUnknownValues: true,
    }),
  );
  const frontendOrigin = process.env.FRONTEND_ORIGIN;
  if (frontendOrigin) {
    app.enableCors({
      origin: frontendOrigin,
      allowedHeaders: ['Content-Type', 'Authorization', 'Idempotency-Key'],
    });
  }
  app.enableShutdownHooks();
  await app.listen(Number(process.env.PORT) || 3000);
}

void bootstrap();
