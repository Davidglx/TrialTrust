import { BadRequestException } from '@nestjs/common';
import type { PatientSource } from '../types/patient.js';
import type { PatientInput } from '../modules/patients/dto/create-patient.dto.js';
export abstract class PatientSourceHelpers {
  public static buildPatientSources(input: PatientInput): PatientSource[] {
    const sources: PatientSource[] = [];
    if (input.text) {
      input.text
        .split(/\r?\n/)
        .map((line) => line.trim())
        .filter(Boolean)
        .forEach((text, index) => {
          sources.push({
            id: `text:${index + 1}`,
            label: `Patient summary, line ${index + 1}`,
            text,
          });
        });
    }
    if (input.structured) {
      const text = JSON.stringify(input.structured);
      if (text.length > 60000)
        throw new BadRequestException(
          'Structured patient data exceeds 60000 characters',
        );
      sources.push({
        id: 'structured:1',
        label: 'Structured patient record',
        text,
      });
    }
    if (
      !sources.length ||
      sources.reduce((size, source) => size + source.text.length, 0) > 60000
    ) {
      throw new BadRequestException(
        'Patient input must contain between 1 and 60000 characters',
      );
    }
    if (sources.length > 500)
      throw new BadRequestException('Patient input exceeds 500 source lines');
    return sources;
  }
}
