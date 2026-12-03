import {
  Body,
  Controller,
  Get,
  Header,
  Headers,
  HttpException,
  HttpStatus,
  MessageEvent,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  Req,
  Sse,
} from '@nestjs/common';
import type { WalletRequest } from '../../types/wallet-auth.js';
import { Observable } from 'rxjs';
import { z } from 'zod';
import { ValidationHelpers } from '../../helpers/validation.js';
import { terminalStages } from '../../types/run.js';
import { createRunSchema } from './dto/create-run.dto.js';
import { WalletAuthService } from '../wallet-auth/wallet-auth.service.js';
import { ReportAnchoringService } from './report-anchoring.service.js';
import { RunsService } from './runs.service.js';
@Controller('runs')
export class RunsController {
  constructor(
    private readonly runs: RunsService,
    private readonly walletAuth: WalletAuthService,
    private readonly anchoring: ReportAnchoringService,
  ) {}
  @Post()
  create(
    @Body()
    body: unknown,
    @Req()
    request: WalletRequest,
  ) {
    const input = ValidationHelpers.parseInput(createRunSchema, body);
    if (!input.trials)
      throw new HttpException(
        'Registry screening requires a Testnet payment. Create a quote for the selected studies.',
        HttpStatus.PAYMENT_REQUIRED,
      );
    return this.runs.create(input, request.walletSession?.owner);
  }
  @Get()
  async list(
    @Req()
    request: WalletRequest,
  ) {
    return { runs: await this.runs.list(request.walletSession?.owner) };
  }
  @Get(':id')
  get(
    @Param('id', ParseUUIDPipe)
    id: string,
    @Req()
    request: WalletRequest,
  ) {
    return this.runs.get(id, request.walletSession?.owner);
  }
  @Get(':id/report')
  report(
    @Param('id', ParseUUIDPipe)
    id: string,
    @Req()
    request: WalletRequest,
  ) {
    return this.runs.report(id, request.walletSession?.owner);
  }
  @Get(':id/report/anchor')
  @Header('Cache-Control', 'no-store')
  async reportAnchor(
    @Param('id', ParseUUIDPipe)
    id: string,
    @Req()
    request: WalletRequest,
  ) {
    return (await this.runs.report(id, request.walletSession?.owner)).receipt;
  }
  @Post(':id/report/anchor')
  @Header('Cache-Control', 'no-store')
  async anchorReport(
    @Param('id', ParseUUIDPipe)
    id: string,
    @Req()
    request: WalletRequest,
  ) {
    return this.anchoring.queue(
      await this.runs.get(id, request.walletSession?.owner),
    );
  }
  @Post(':id/cancel')
  cancel(
    @Param('id', ParseUUIDPipe)
    id: string,
    @Req()
    request: WalletRequest,
  ) {
    return this.runs.cancel(id, request.walletSession?.owner);
  }
  @Sse(':id/events')
  async events(
    @Param('id', ParseUUIDPipe)
    id: string,
    @Headers('last-event-id')
    lastId: string | undefined,
    @Query('after')
    after: string | undefined,
    @Req()
    request: WalletRequest,
  ): Promise<Observable<MessageEvent>> {
    await this.runs.get(id, request.walletSession?.owner);
    const cursor = ValidationHelpers.parseInput(
      z.coerce.number().int().nonnegative().default(0),
      lastId ?? after,
    );
    return new Observable((subscriber) => {
      let sequence = cursor;
      let polling = false;
      const poll = async () => {
        if (polling || subscriber.closed) return;
        polling = true;
        try {
          if (
            request.walletSession &&
            this.walletAuth.session(request)?.owner !==
              request.walletSession.owner
          ) {
            subscriber.complete();
            return;
          }
          const run = await this.runs.get(id, request.walletSession?.owner);
          for (const event of run.events.filter(
            (item) => item.sequence > sequence,
          )) {
            subscriber.next({
              id: String(event.sequence),
              type: 'progress',
              data: event,
            });
            sequence = event.sequence;
          }
          if (terminalStages.has(run.stage)) subscriber.complete();
        } catch (error) {
          subscriber.error(error);
        } finally {
          polling = false;
        }
      };
      void poll();
      const timer = setInterval(poll, 250);
      return () => clearInterval(timer);
    });
  }
}
