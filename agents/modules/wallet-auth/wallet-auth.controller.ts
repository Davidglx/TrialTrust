import { TESTNET_GENESIS_HASH } from '../../config/wallet-network.js';
import { Body, Controller, Get, Inject, Post, Req, Res } from '@nestjs/common';
import type { Request, Response } from 'express';
import { ENVIRONMENT, type Environment } from '../../config/environment.js';
import { ValidationHelpers } from '../../helpers/validation.js';
import { WalletCookieHelpers } from '../../helpers/wallet-cookies.js';
import {
  walletChallengeSchema,
  walletVerifySchema,
} from './dto/wallet-login.dto.js';
import {
  WalletAuthService,
  walletSessionLifetime,
} from './wallet-auth.service.js';
@Controller('auth')
export class WalletAuthController {
  constructor(
    private readonly auth: WalletAuthService,
    @Inject(ENVIRONMENT)
    private readonly environment: Environment,
  ) {}
  @Get('session')
  session(
    @Req()
    request: Request,
    @Res({ passthrough: true })
    response: Response,
  ) {
    response.setHeader('Cache-Control', 'no-store');
    const session = this.auth.session(request);
    return {
      enabled: this.environment.WALLET_AUTH_ENABLED === 'true',
      genesisHash: TESTNET_GENESIS_HASH,
      session: session
        ? {
            account: session.account,
            network: session.network,
            expiresAt: session.expiresAt,
          }
        : null,
    };
  }
  @Post('challenge')
  challenge(
    @Req()
    request: Request,
    @Body()
    body: unknown,
    @Res({ passthrough: true })
    response: Response,
  ) {
    const origin = this.auth.origin(request);
    const input = ValidationHelpers.parseInput(walletChallengeSchema, body);
    const value = this.auth.challenge(input.account, input.genesisHash, origin);
    response.setHeader('Cache-Control', 'no-store');
    WalletCookieHelpers.setWalletCookie(
      response,
      WalletCookieHelpers.challengeCookie,
      value.id,
      90000,
      origin.startsWith('https:'),
    );
    return { id: value.id, message: value.message, expiresAt: value.expiresAt };
  }
  @Post('verify')
  async verify(
    @Req()
    request: Request,
    @Body()
    body: unknown,
    @Res({ passthrough: true })
    response: Response,
  ) {
    const origin = this.auth.origin(request);
    const input = ValidationHelpers.parseInput(walletVerifySchema, body);
    const result = await this.auth.verify(
      input.id,
      WalletCookieHelpers.readCookie(
        request,
        WalletCookieHelpers.challengeCookie,
      ),
      origin,
      input.signature,
    );
    this.auth.logout(request);
    response.setHeader('Cache-Control', 'no-store');
    WalletCookieHelpers.setWalletCookie(
      response,
      WalletCookieHelpers.challengeCookie,
      '',
      0,
      origin.startsWith('https:'),
    );
    WalletCookieHelpers.setWalletCookie(
      response,
      WalletCookieHelpers.sessionCookie,
      result.token,
      walletSessionLifetime,
      origin.startsWith('https:'),
    );
    return {
      account: result.session.account,
      network: result.session.network,
      expiresAt: result.session.expiresAt,
    };
  }
  @Post('logout')
  logout(
    @Req()
    request: Request,
    @Res({ passthrough: true })
    response: Response,
  ) {
    const origin = this.auth.origin(request);
    this.auth.logout(request);
    WalletCookieHelpers.setWalletCookie(
      response,
      WalletCookieHelpers.challengeCookie,
      '',
      0,
      origin.startsWith('https:'),
    );
    WalletCookieHelpers.setWalletCookie(
      response,
      WalletCookieHelpers.sessionCookie,
      '',
      0,
      origin.startsWith('https:'),
    );
    response.setHeader('Cache-Control', 'no-store');
    return { signedOut: true };
  }
}
