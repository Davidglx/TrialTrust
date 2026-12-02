import { Module } from '@nestjs/common';
import { IdentityModule } from '../identity/identity.module.js';
import { RunsModule } from '../runs/runs.module.js';
import { ConcordiumPaymentService } from './concordium-payment.service.js';
import { ScreeningPaymentController } from './screening-payment.controller.js';
import { ScreeningPaymentService } from './screening-payment.service.js';

@Module({
  imports: [RunsModule, IdentityModule],
  controllers: [ScreeningPaymentController],
  providers: [ScreeningPaymentService, ConcordiumPaymentService],
})
export class ScreeningPaymentModule {}
