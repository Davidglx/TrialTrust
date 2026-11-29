import { Module } from '@nestjs/common';
import { claudeProvider } from './claude.provider.js';
import { IntelligenceService } from './intelligence.service.js';
@Module({
  providers: [claudeProvider, IntelligenceService],
  exports: [IntelligenceService],
})
export class IntelligenceModule {}
