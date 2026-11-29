import { Controller, Get } from '@nestjs/common';
import { IdentityService } from './identity.service.js';
@Controller('agents')
export class IdentityController {
  constructor(private readonly identity: IdentityService) {}
  @Get()
  cards() {
    return { agents: this.identity.cards() };
  }
}
