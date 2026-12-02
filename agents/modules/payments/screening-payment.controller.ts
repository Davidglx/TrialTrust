import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Headers,
  Param,
  ParseUUIDPipe,
  Post,
  Req,
  Res,
} from '@nestjs/common';
import {
  decodePaymentSignatureHeader,
  encodePaymentRequiredHeader,
  encodePaymentResponseHeader,
} from '@x402/core/http';
import type { Response } from 'express';
import { z } from 'zod';
import { ValidationHelpers } from '../../helpers/validation.js';
import type { WalletRequest } from '../../types/wallet-auth.js';
import { providedTrialSchema } from '../trials/dto/provided-trial.dto.js';
import { ScreeningPaymentService } from './screening-payment.service.js';

const quoteSchema = z
  .object({ patientId: z.uuid(), trial: providedTrialSchema })
  .strict();
@Controller('screening-payments')
export class ScreeningPaymentController {
  constructor(private readonly payments: ScreeningPaymentService) {}

  @Post(':id')
  quote(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: unknown,
    @Req() request: WalletRequest,
    @Res({ passthrough: true }) response: Response,
  ) {
    const input = ValidationHelpers.parseInput(quoteSchema, body);
    const job = this.payments.quote(
      id,
      input.patientId,
      input.trial,
      request.walletSession,
    );
    return this.respond(job, response);
  }

  @Get(':id')
  get(
    @Param('id', ParseUUIDPipe) id: string,
    @Req() request: WalletRequest,
    @Res({ passthrough: true }) response: Response,
  ) {
    response.setHeader('Cache-Control', 'no-store');
    return this.payments.get(id, request.walletSession);
  }

  @Post(':id/settle')
  async settle(
    @Param('id', ParseUUIDPipe) id: string,
    @Headers('payment-signature') proof: string | undefined,
    @Req() request: WalletRequest,
    @Res({ passthrough: true }) response: Response,
  ) {
    let payload;
    try {
      if (
        proof !== undefined &&
        (typeof proof !== 'string' || proof.length > 8192 || !proof.length)
      )
        throw new Error();
      payload = proof ? decodePaymentSignatureHeader(proof) : undefined;
    } catch {
      throw new BadRequestException('Invalid PAYMENT-SIGNATURE header');
    }
    return this.respond(
      await this.payments.settle(id, payload, request.walletSession),
      response,
    );
  }

  private respond(
    job: ReturnType<ScreeningPaymentService['get']>,
    response: Response,
  ) {
    response.setHeader('Cache-Control', 'no-store');
    if (job.quote) {
      response.setHeader(
        'PAYMENT-REQUIRED',
        encodePaymentRequiredHeader(job.quote),
      );
      response.status(402);
    } else if (
      job.status === 'pending' ||
      (job.status === 'settled' && !job.runId)
    ) {
      response.status(202);
    } else if (job.payment) {
      response.setHeader(
        'PAYMENT-RESPONSE',
        encodePaymentResponseHeader({
          success: true,
          network: job.payment.network,
          transaction: job.payment.transaction,
          payer: job.payment.payer,
        }),
      );
      response.status(200);
    } else {
      response.status(409);
    }
    return job;
  }
}
