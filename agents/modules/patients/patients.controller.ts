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
    const patient = this.patients.create(
      ValidationHelpers.parseInput(patientInputSchema, body),
    );
    this.storage.assignOwner(
      'patient',
      patient.id,
      request.walletSession?.owner,
    );
    return patient;
  }
  @Get(':id')
  get(
    @Param('id', ParseUUIDPipe)
    id: string,
    @Req()
    request: WalletRequest,
  ) {
    this.storage.requireOwner('patient', id, request.walletSession?.owner);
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
    const patient = await this.patients.upload(file, body);
    this.storage.assignOwner(
      'patient',
      patient.id,
      request.walletSession?.owner,
    );
    return patient;
  }
}
