import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import type { INestApplication } from '@nestjs/common';
import {
  json,
  static as staticFiles,
  type Request,
  type Response,
  type NextFunction,
} from 'express';
import { resolve } from 'node:path';
import helmet from 'helmet';
import { AppModule } from '../app.module.js';
import { ENVIRONMENT, type Environment } from './environment.js';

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
  if (environment.FRONTEND_DIRECTORY) {
    const directory = resolve(environment.FRONTEND_DIRECTORY);
    const serve = staticFiles(directory, {
      setHeaders(response, filePath) {
        response.setHeader(
          'Cache-Control',
          filePath.startsWith(resolve(directory, 'assets') + '/')
            ? 'public, max-age=31536000, immutable'
            : 'no-cache',
        );
      },
    });
    app.use((request: Request, response: Response, next: NextFunction) => {
      if (
        /^\/api(?:\/|$)/i.test(request.path) ||
        !['GET', 'HEAD'].includes(request.method)
      ) {
        next();
        return;
      }
      response.setHeader('X-Content-Type-Options', 'nosniff');
      response.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
      response.setHeader('X-Frame-Options', 'DENY');
      const workspace =
        request.path === '/workspace' || request.path === '/workspace/';
      if (workspace) {
        response.setHeader('X-Robots-Tag', 'noindex');
      }
      // documentation pages are client-side routes served by the same document.
      const docs = /^\/docs(?:\/[a-z0-9-]+)?\/?$/.test(request.path);
      serve(request, response, (error?: unknown) => {
        if (error || (request.path !== '/' && !workspace && !docs)) {
          next(error);
          return;
        }
        response.setHeader('Cache-Control', 'no-cache');
        response.sendFile(resolve(directory, 'index.html'), next);
      });
    });
  }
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
