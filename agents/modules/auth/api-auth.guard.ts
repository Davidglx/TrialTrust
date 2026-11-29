import {
  CanActivate,
  ExecutionContext,
  Inject,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { timingSafeEqual } from 'node:crypto';
import type { Request } from 'express';
import { ENVIRONMENT, type Environment } from '../../config/environment.js';

@Injectable()
export class ApiAuthGuard implements CanActivate {
  constructor(@Inject(ENVIRONMENT) private readonly environment: Environment) {}
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<Request>();
    if (request.path === '/api/health' || !this.environment.API_ACCESS_TOKEN)
      return true;
    const supplied = request.headers.authorization ?? '';
    const expected = `Bearer ${this.environment.API_ACCESS_TOKEN}`;
    if (
      Buffer.byteLength(supplied) !== Buffer.byteLength(expected) ||
      !timingSafeEqual(Buffer.from(supplied), Buffer.from(expected))
    ) {
      throw new UnauthorizedException('Valid bearer token required');
    }
    return true;
  }
}
