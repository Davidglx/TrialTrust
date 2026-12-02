import { Module } from '@nestjs/common';
import { IdentityModule } from '../identity/identity.module.js';
import { IntelligenceModule } from '../intelligence/intelligence.module.js';
import { PatientsModule } from '../patients/patients.module.js';
import { TrialsModule } from '../trials/trials.module.js';
import { CoordinatorService } from './coordinator.service.js';
import { ReportAnchoringService } from './report-anchoring.service.js';
import { RunsController } from './runs.controller.js';
import { RunsService } from './runs.service.js';
@Module({
  imports: [PatientsModule, TrialsModule, IntelligenceModule, IdentityModule],
  controllers: [RunsController],
  providers: [CoordinatorService, RunsService, ReportAnchoringService],
  exports: [RunsService],
})
export class RunsModule {}
