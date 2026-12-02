import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import type { INestApplication } from '@nestjs/common';
import { json } from 'express';
import helmet from 'helmet';
import { AppModule } from './app.module.js';
import { ENVIRONMENT, type Environment } from './config/environment.js';

export async function createApplication() {
  const app = await NestFactory.create(AppModule, {
    bodyParser: false,
    logger: ['error', 'warn', 'log'],
  });
  configureApplication(app);
  return app;
}

export function configureApplication(app: INestApplication): void {
  const environment = app.get<Environment>(ENVIRONMENT);
  app.setGlobalPrefix('api');
  app.use(helmet());
  app.use(json({ limit: '1mb' }));
  app.enableCors({
    origin: [
      environment.CORS_ORIGIN,
      ...environment.WALLET_ALLOWED_ORIGINS.split(',').map((value) =>
        value.trim(),
      ),
    ],
    credentials: true,
    methods: ['GET', 'POST'],
    allowedHeaders: [
      'Content-Type',
      'Authorization',
      'Last-Event-ID',
      'Payment-Signature',
    ],
    exposedHeaders: ['Payment-Required', 'Payment-Response'],
  });
  app.enableShutdownHooks();
}
