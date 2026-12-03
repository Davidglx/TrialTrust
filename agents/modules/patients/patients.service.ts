import { BadRequestException, Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { PDFParse } from 'pdf-parse';
import { PatientSourceHelpers } from '../../helpers/patient-sources.js';
import { ValidationHelpers } from '../../helpers/validation.js';
import {
  patientInputSchema,
  uploadPatientSchema,
  type PatientInput,
} from './dto/create-patient.dto.js';
import type { PatientRecord, PatientSource } from '../../types/patient.js';
import { StorageService } from '../storage/storage.service.js';
@Injectable()
export class PatientsService {
  constructor(private readonly storage: StorageService) {}
  create(input: PatientInput, owner?: string): Promise<PatientRecord> {
    return this.save(
      input,
      PatientSourceHelpers.buildPatientSources(input),
      owner,
    );
  }
  private async save(
    input: PatientInput,
    sources: PatientSource[],
    owner?: string,
  ): Promise<PatientRecord> {
    const patient: PatientRecord = {
      id: randomUUID(),
      externalId: input.externalId,
      provenance: input.provenance,
      createdAt: new Date().toISOString(),
      sources,
    };
    await this.storage.savePatient(patient, owner);
    return patient;
  }
  get(id: string): Promise<PatientRecord> {
    return this.storage.getPatient(id);
  }
  async upload(
    file: Express.Multer.File | undefined,
    metadata: unknown,
    owner?: string,
  ): Promise<PatientRecord> {
    if (!file || !file.buffer.length)
      throw new BadRequestException('A non-empty file is required');
    const options = ValidationHelpers.parseInput(
      uploadPatientSchema,
      metadata ?? {},
    );
    if (file.buffer.length > 5 * 1024 * 1024)
      throw new BadRequestException('File exceeds 5 MiB');
    const name = file.originalname.toLowerCase();
    if (name.endsWith('.pdf')) {
      if (file.buffer.subarray(0, 5).toString() !== '%PDF-')
        throw new BadRequestException('Invalid PDF signature');
      return this.uploadPdf(file.buffer, options, owner);
    }
    const text = new TextDecoder('utf-8', { fatal: true });
    let content: string;
    try {
      content = text.decode(file.buffer);
    } catch {
      throw new BadRequestException('File must contain UTF-8 text');
    }
    if (name.endsWith('.json')) {
      let structured: unknown;
      try {
        structured = JSON.parse(content);
      } catch {
        throw new BadRequestException('Invalid JSON document');
      }
      return this.create(
        ValidationHelpers.parseInput(patientInputSchema, {
          ...options,
          text: undefined,
          structured,
        }),
        owner,
      );
    }
    if (!name.endsWith('.txt'))
      throw new BadRequestException('Supported files: PDF, TXT, JSON');
    return this.create(
      ValidationHelpers.parseInput(patientInputSchema, {
        ...options,
        text: content,
      }),
      owner,
    );
  }
  private async uploadPdf(
    buffer: Buffer,
    options: PatientInput,
    owner?: string,
  ): Promise<PatientRecord> {
    const parser = new PDFParse({
      data: new Uint8Array(buffer),
      isEvalSupported: false,
    });
    try {
      const info = await parser.getInfo();
      if (info.total > 50)
        throw new BadRequestException('PDF exceeds 50 pages');
      const result = await parser.getText();
      if (!result.text.trim())
        throw new BadRequestException(
          'PDF has no extractable text; OCR is not connected yet',
        );
      const input = ValidationHelpers.parseInput(patientInputSchema, {
        ...options,
        text: result.text,
      });
      const sources = result.pages
        .filter((page) => page.text.trim())
        .map((page) => ({
          id: `pdf:${page.num}`,
          label: `Patient PDF, page ${page.num}`,
          text: page.text.trim(),
        }));
      if (!sources.length)
        throw new BadRequestException('PDF has no extractable page text');
      return this.save(input, sources, owner);
    } catch (error) {
      if (error instanceof BadRequestException) throw error;
      throw new BadRequestException(
        'PDF could not be parsed; supply a text PDF or pasted summary',
      );
    } finally {
      await parser.destroy();
    }
  }
}
