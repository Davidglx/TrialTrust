import { Global, Module } from '@nestjs/common';
import { WalletAuthController } from './wallet-auth.controller.js';
import { WalletAuthService } from './wallet-auth.service.js';
import { WalletVerifierService } from './wallet-verifier.service.js';
@Global()
@Module({
  controllers: [WalletAuthController],
  providers: [WalletAuthService, WalletVerifierService],
  exports: [WalletAuthService],
})
export class WalletAuthModule {}
