import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { WalletAuthModule } from '../wallet-auth/wallet-auth.module.js';
import { ApiAuthGuard } from './api-auth.guard.js';
@Module({
  imports: [WalletAuthModule],
  providers: [{ provide: APP_GUARD, useClass: ApiAuthGuard }],
})
export class AuthModule {}
