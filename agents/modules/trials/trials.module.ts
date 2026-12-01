import { RetrievalService } from '../retrieval/retrieval.service.js';
import { Module } from '@nestjs/common';
import { TrialsController } from './trials.controller.js';
import { TrialsService } from './trials.service.js';
@Module({
  controllers: [TrialsController],
  providers: [TrialsService, RetrievalService],
  exports: [TrialsService],
})
export class TrialsModule {}
