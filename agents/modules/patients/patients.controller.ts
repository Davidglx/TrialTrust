import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Req,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import type { WalletRequest } from '../../types/wallet-auth.js';
import { StorageService } from '../storage/storage.service.js';
import { FileInterceptor } from '@nestjs/platform-express';
import { ValidationHelpers } from '../../helpers/validation.js';
import { patientInputSchema } from './dto/create-patient.dto.js';
import { PatientsService } from './patients.service.js';
@Controller('patients')
export class PatientsController {
  constructor(
    private readonly patients: PatientsService,
    private readonly storage: StorageService,
  ) {}
  @Post()
  create(
    @Body()
    body: unknown,
    @Req()
    request: WalletRequest,
  ) {
    return this.patients.create(
      ValidationHelpers.parseInput(patientInputSchema, body),
      request.walletSession?.owner,
    );
  }
  @Get(':id')
  async get(
    @Param('id', ParseUUIDPipe)
    id: string,
    @Req()
    request: WalletRequest,
  ) {
    await this.storage.requireOwner(
      'patient',
      id,
      request.walletSession?.owner,
    );
    return this.patients.get(id);
  }
  @Post('upload')
  @UseInterceptors(
    FileInterceptor('file', {
      limits: {
        fileSize: 5 * 1024 * 1024,
        files: 1,
        fields: 2,
        fieldSize: 1024,
      },
    }),
  )
  async upload(
    @UploadedFile()
    file: Express.Multer.File | undefined,
    @Body()
    body: unknown,
    @Req()
    request: WalletRequest,
  ) {
    return this.patients.upload(file, body, request.walletSession?.owner);
  }
}
