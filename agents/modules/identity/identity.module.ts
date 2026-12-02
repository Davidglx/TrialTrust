import { Module } from '@nestjs/common';
import { AgentRegistryService } from './agent-registry.service.js';
import { IdentityController } from './identity.controller.js';
import { IdentityService } from './identity.service.js';
@Module({
  controllers: [IdentityController],
  providers: [IdentityService, AgentRegistryService],
  exports: [IdentityService, AgentRegistryService],
})
export class IdentityModule {}
