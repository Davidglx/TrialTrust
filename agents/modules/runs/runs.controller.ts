import {
  Body,
  Controller,
  Get,
  Headers,
  MessageEvent,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  Sse,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { z } from 'zod';
import { parseInput } from '../../helpers/validation.js';
import { terminalStages } from '../../types/run.js';
import { createRunSchema } from './dto/create-run.dto.js';
import { RunsService } from './runs.service.js';

@Controller('runs')
export class RunsController {
  constructor(private readonly runs: RunsService) {}
  @Post()
  create(@Body() body: unknown) {
    return this.runs.create(parseInput(createRunSchema, body));
  }
  @Get()
  list() {
    return { runs: this.runs.list() };
  }
  @Get(':id')
  get(@Param('id', ParseUUIDPipe) id: string) {
    return this.runs.get(id);
  }
  @Get(':id/report')
  report(@Param('id', ParseUUIDPipe) id: string) {
    return this.runs.report(id);
  }
  @Post(':id/cancel')
  cancel(@Param('id', ParseUUIDPipe) id: string) {
    return this.runs.cancel(id);
  }
  @Sse(':id/events')
  events(
    @Param('id', ParseUUIDPipe) id: string,
    @Headers('last-event-id') lastId: string | undefined,
    @Query('after') after: string | undefined,
  ): Observable<MessageEvent> {
    this.runs.get(id);
    const cursor = parseInput(
      z.coerce.number().int().nonnegative().default(0),
      lastId ?? after,
    );
    return new Observable((subscriber) => {
      let sequence = cursor;
      const poll = () => {
        try {
          const run = this.runs.get(id);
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
        }
      };
      poll();
      const timer = setInterval(poll, 250);
      return () => clearInterval(timer);
    });
  }
}
