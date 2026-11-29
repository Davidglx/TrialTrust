import { Controller, Get, Inject } from '@nestjs/common';
import { ENVIRONMENT, type Environment } from '../../config/environment.js';
@Controller('health')
export class HealthController {
  constructor(@Inject(ENVIRONMENT) private readonly environment: Environment) {}
  @Get()
  get() {
    return {
      status: 'ok',
      service: 'trialtrust-agents',
      model: this.environment.ANTHROPIC_MODEL,
      aiConfigured: Boolean(this.environment.ANTHROPIC_API_KEY),
      registry: 'clinicaltrials.gov',
      identity: 'local',
      payments: 'not_connected',
    };
  }
}
