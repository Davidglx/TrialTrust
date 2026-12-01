import { TESTNET_GENESIS_HASH } from '../../config/wallet-network.js';
import {
  BadRequestException,
  ForbiddenException,
  Inject,
  Injectable,
  ServiceUnavailableException,
  UnauthorizedException,
  HttpException,
} from '@nestjs/common';
import { AccountAddress } from '@concordium/web-sdk';
import type { AccountTransactionSignature } from '@concordium/web-sdk';
import { createHash, randomBytes } from 'node:crypto';
import type { Request } from 'express';
import { ENVIRONMENT, type Environment } from '../../config/environment.js';
import type {
  WalletChallenge,
  WalletSession,
} from '../../types/wallet-auth.js';
import { WalletCookieHelpers } from '../../helpers/wallet-cookies.js';
import { WalletVerifierService } from './wallet-verifier.service.js';
const hash = (value: string) =>
  createHash('sha256').update(value).digest('hex');
export const walletSessionLifetime = 8 * 60 * 60 * 1000;
@Injectable()
export class WalletAuthService {
  private readonly challenges = new Map<string, WalletChallenge>();
  private readonly verifying = new Map<
    string,
    {
      cancelled: boolean;
    }
  >();
  private readonly sessions = new Map<string, WalletSession>();
  constructor(
    @Inject(ENVIRONMENT)
    private readonly environment: Environment,
    private readonly verifier: WalletVerifierService,
  ) {}
  origin(request: Request): string {
    const origin = request.headers.origin;
    const allowed = [
      this.environment.CORS_ORIGIN,
      ...this.environment.WALLET_ALLOWED_ORIGINS.split(',').map((value) =>
        value.trim(),
      ),
    ];
    if (!origin || !allowed.includes(origin))
      throw new ForbiddenException('This origin is not allowed to sign in');
    return origin;
  }
  challenge(
    account: string,
    genesisHash: string,
    origin: string,
  ): WalletChallenge {
    if (genesisHash !== TESTNET_GENESIS_HASH)
      throw new BadRequestException('Switch your Concordium wallet to Testnet');
    try {
      AccountAddress.fromBase58(account);
    } catch {
      throw new BadRequestException('Invalid Concordium account');
    }
    this.prune();
    if (this.challenges.size + this.verifying.size >= 500)
      throw new HttpException(
        'Too many sign-in requests; try again shortly',
        429,
      );
    const id = randomBytes(32).toString('hex');
    const expiresAt = Date.now() + 90000;
    const message = `TrialTrust sign-in\n\nSign in to your screening workspace. This message authorizes no transactions or payments.\n\nOrigin: ${origin}\nAccount: ${account}\nNetwork: Concordium Testnet\nNonce: ${id}\nExpires: ${new Date(expiresAt).toISOString()}`;
    const challenge = { id, account, origin, message, expiresAt };
    this.challenges.set(id, challenge);
    return challenge;
  }
  async verify(
    id: string,
    browserChallenge: string | undefined,
    origin: string,
    signature: AccountTransactionSignature,
  ) {
    const pending = this.challenges.get(id);
    if (
      !pending ||
      browserChallenge !== id ||
      pending.origin !== origin ||
      pending.expiresAt <= Date.now()
    )
      throw new UnauthorizedException('Sign-in expired. Please connect again.');
    this.challenges.delete(id);
    const verification = { cancelled: false };
    this.verifying.set(id, verification);
    let valid: boolean;
    try {
      valid = await this.verifier.verify(
        pending.account,
        pending.message,
        signature,
      );
    } catch {
      throw new ServiceUnavailableException(
        'Wallet verification is temporarily unavailable. Please try again.',
      );
    } finally {
      this.verifying.delete(id);
    }
    if (verification.cancelled || pending.expiresAt <= Date.now())
      throw new UnauthorizedException('Sign-in expired. Please connect again.');
    if (!valid)
      throw new UnauthorizedException(
        'The wallet signature could not be verified',
      );
    this.prune();
    if (this.sessions.size >= 2000)
      throw new ServiceUnavailableException(
        'Sign-in is busy. Please try again shortly.',
      );
    const token = randomBytes(32).toString('hex');
    const address = AccountAddress.fromBase58(pending.account);
    const session: WalletSession = {
      account: pending.account,
      owner: Buffer.from(AccountAddress.toBuffer(address))
        .subarray(0, 29)
        .toString('hex'),
      network: 'testnet',
      expiresAt: Date.now() + walletSessionLifetime,
    };
    this.sessions.set(hash(token), session);
    return { token, session };
  }
  session(request: Request): WalletSession | null {
    const token = WalletCookieHelpers.readCookie(
      request,
      WalletCookieHelpers.sessionCookie,
    );
    if (!token) return null;
    const value = this.sessions.get(hash(token));
    if (!value) return null;
    if (value.expiresAt <= Date.now()) {
      this.sessions.delete(hash(token));
      return null;
    }
    return value;
  }
  logout(request: Request) {
    const challenge = WalletCookieHelpers.readCookie(
      request,
      WalletCookieHelpers.challengeCookie,
    );
    if (challenge) {
      this.challenges.delete(challenge);
      const active = this.verifying.get(challenge);
      if (active) active.cancelled = true;
    }
    const token = WalletCookieHelpers.readCookie(
      request,
      WalletCookieHelpers.sessionCookie,
    );
    if (token) this.sessions.delete(hash(token));
  }
  private prune() {
    for (const [key, value] of this.challenges)
      if (value.expiresAt <= Date.now()) this.challenges.delete(key);
    for (const [key, value] of this.sessions)
      if (value.expiresAt <= Date.now()) this.sessions.delete(key);
  }
}
