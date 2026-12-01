import {
  CanActivate,
  ExecutionContext,
  Inject,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { timingSafeEqual } from 'node:crypto';
import type { WalletRequest } from '../../types/wallet-auth.js';
import { WalletAuthService } from '../wallet-auth/wallet-auth.service.js';
import { ENVIRONMENT, type Environment } from '../../config/environment.js';

@Injectable()
export class ApiAuthGuard implements CanActivate {
  constructor(
    @Inject(ENVIRONMENT) private readonly environment: Environment,
    private readonly wallet: WalletAuthService,
  ) {}
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<WalletRequest>();
    if (
      [
        '/api/health',
        '/api/auth/session',
        '/api/auth/challenge',
        '/api/auth/verify',
        '/api/auth/logout',
      ].includes(request.path)
    )
      return true;
    const supplied = request.headers.authorization ?? '';
    const expected = `Bearer ${this.environment.API_ACCESS_TOKEN}`;
    if (
      this.environment.API_ACCESS_TOKEN &&
      Buffer.byteLength(supplied) === Buffer.byteLength(expected) &&
      timingSafeEqual(Buffer.from(supplied), Buffer.from(expected))
    )
      return true;
    if (this.environment.WALLET_AUTH_ENABLED === 'true') {
      const session = this.wallet.session(request);
      if (!session)
        throw new UnauthorizedException('Connect your wallet to continue');
      if (request.method !== 'GET') this.wallet.origin(request);
      request.walletSession = session;
      return true;
    }
    if (this.environment.API_ACCESS_TOKEN)
      throw new UnauthorizedException('Valid bearer token required');
    return true;
  }
}
