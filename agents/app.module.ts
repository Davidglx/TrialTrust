import { Module } from '@nestjs/common';
import { ConfigModule } from './config/config.module.js';
import { AuthModule } from './modules/auth/auth.module.js';
import { HealthModule } from './modules/health/health.module.js';
import { RunsModule } from './modules/runs/runs.module.js';
import { ScreeningPaymentModule } from './modules/payments/screening-payment.module.js';
import { StorageModule } from './modules/storage/storage.module.js';
@Module({
  imports: [
    ConfigModule,
    StorageModule,
    AuthModule,
    HealthModule,
    RunsModule,
    ScreeningPaymentModule,
  ],
})
export class AppModule {}
