import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Header,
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

const quoteSchema = z.union([
  z.object({ patientId: z.uuid(), trial: providedTrialSchema }).strict(),
  z
    .object({
      patientId: z.uuid(),
      trialIds: z
        .array(z.string().regex(/^(?:NCT|ISRCTN)\d{8}$/))
        .min(1)
        .max(5),
    })
    .strict(),
]);
@Controller('screening-payments')
export class ScreeningPaymentController {
  constructor(private readonly payments: ScreeningPaymentService) {}

  @Post(':id')
  async quote(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: unknown,
    @Req() request: WalletRequest,
    @Res({ passthrough: true }) response: Response,
  ) {
    const input = ValidationHelpers.parseInput(quoteSchema, body);
    const job =
      'trialIds' in input
        ? await this.payments.quoteRegistry(
            id,
            input.patientId,
            input.trialIds,
            request.walletSession,
          )
        : await this.payments.quote(
            id,
            input.patientId,
            input.trial,
            request.walletSession,
          );
    return this.respond(job, response);
  }

  @Get('browser')
  @Header('Cache-Control', 'no-store')
  browserAvailable(@Req() request: WalletRequest) {
    return this.payments.browserAvailability(request.walletSession);
  }

  @Post(':id/refresh')
  @Header('Cache-Control', 'no-store')
  refreshQuote(
    @Param('id', ParseUUIDPipe) id: string,
    @Req() request: WalletRequest,
  ) {
    return this.payments.refreshQuote(id, request.walletSession);
  }

  @Post(':id/browser')
  prepareBrowser(
    @Param('id', ParseUUIDPipe) id: string,
    @Req() request: WalletRequest,
    @Res({ passthrough: true }) response: Response,
  ) {
    response.setHeader('Cache-Control', 'no-store');
    return this.payments.prepareBrowser(id, request.walletSession);
  }

  @Post(':id/browser/confirm')
  confirmBrowser(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: unknown,
    @Req() request: WalletRequest,
    @Res({ passthrough: true }) response: Response,
  ) {
    const input = ValidationHelpers.parseInput(
      z.object({ transaction: z.string().regex(/^[a-f0-9]{64}$/) }).strict(),
      body,
    );
    response.setHeader('Cache-Control', 'no-store');
    return this.payments.confirmBrowser(
      id,
      input.transaction,
      request.walletSession,
    );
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
    job: Awaited<ReturnType<ScreeningPaymentService['get']>>,
    response: Response,
  ) {
    response.setHeader('Cache-Control', 'no-store');
    if (job.status === 'quoted' && job.quote) {
      response.setHeader(
        'PAYMENT-REQUIRED',
        encodePaymentRequiredHeader(job.quote),
      );
      response.status(402);
    } else if (
      job.status === 'pending' ||
      job.status === 'browser' ||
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
