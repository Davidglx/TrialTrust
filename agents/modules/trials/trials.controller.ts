import { Controller, Get, Param, Query } from '@nestjs/common';
import { ValidationHelpers } from '../../helpers/validation.js';
import { trialSearchSchema } from './dto/search-trials.dto.js';
import { TrialsService } from './trials.service.js';
@Controller('trials')
export class TrialsController {
  constructor(private readonly trials: TrialsService) {}
  @Get()
  search(
    @Query()
    query: unknown,
  ) {
    return this.trials.search(
      ValidationHelpers.parseInput(trialSearchSchema, query),
    );
  }
  @Get(':id')
  get(
    @Param('id')
    id: string,
  ) {
    return this.trials.get(id);
  }
}
