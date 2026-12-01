// @vitest-environment node
import { describe, expect, it, vi } from 'vitest';
import { writeFile } from 'node:fs/promises';
import { generateKeyPairSync, sign } from 'node:crypto';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { ReportHelpers } from '../../src/helpers/report-helpers';
import { completedRun, patient } from './fixtures';
vi.mock('../../src/helpers/report-helpers', async (original) => {
  const actual = await original<typeof import('../../src/helpers/report-helpers')>();
  return {
    ...actual,
    ReportHelpers: Object.assign(actual.ReportHelpers, {
      mathFonts: [400, 600].map((fontWeight) => ({
        src: `${process.cwd()}/node_modules/@fontsource/noto-sans-math/files/noto-sans-math-latin-400-normal.woff`,
        fontWeight,
      })),
      reportFonts: [
        {
          src: `${process.cwd()}/node_modules/@fontsource/geist/files/geist-latin-400-normal.woff`,
          fontWeight: 400,
        },
        {
          src: `${process.cwd()}/node_modules/@fontsource/geist/files/geist-latin-600-normal.woff`,
          fontWeight: 600,
        },
      ],
    }),
  };
});
async function readPdf(blob: Blob) {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  const task = getDocument({
    data: bytes.slice(),
    useSystemFonts: false,
  });
  const document = await task.promise;
  const pages: string[] = [];
  for (let n = 1; n <= document.numPages; n++) {
    const page = await document.getPage(n);
    const content = await page.getTextContent();
    pages.push(content.items.map((item) => ('str' in item ? item.str : '')).join(' '));
  }
  await task.destroy();
  return { bytes, pages, text: pages.join(' ') };
}
describe('branded PDF report', () => {
  it('creates a real branded PDF containing every finding, source quote, question and honest verification note', async () => {
    const run = completedRun();
    const pair = generateKeyPairSync('ed25519');
    const report = run.report!;
    report.trials[0].criteria[2].text = 'eGFR ≥60 mL/min/1.73 m²; α ≤ β';
    report.results[0].findings[2].missingInformation.push('Measured concentration in μmol/L');
    report.profile.facts = [{ label: 'HbA1c', value: '8.2%', evidence: [] }];
    const publicKey = pair.publicKey.export({ type: 'spki', format: 'pem' }).toString();
    const digest = await ReportHelpers.hashReport(report);
    const receipt = {
      ...run.receipt!,
      publicKey,
      keyId: await ReportHelpers.hashReport(publicKey),
      reportDigest: digest,
      signature: sign(null, Buffer.from(digest), pair.privateKey).toString('base64'),
    };
    const blob = await ReportHelpers.renderAgentReport({ report, receipt }, patient);
    expect(blob.type).toBe('application/pdf');
    const pdf = await readPdf(blob);
    expect(new TextDecoder().decode(pdf.bytes.slice(0, 8))).toMatch(/^%PDF-/);
    await writeFile('/private/tmp/trialtrust-report-preview.pdf', pdf.bytes);
    expect(pdf.pages.length).toBeGreaterThanOrEqual(3);
    for (const page of pdf.pages) {
      expect(page).toContain('TrialTrust');
      expect(page).toContain('Prepared for study-team review');
    }
    for (const phrase of [
      'A study of metabolic health',
      'Age 40 to 75',
      'Recorded age is within range.',
      '55 years old',
      'Patient summary, line 1',
      'Potential conflict',
      'Current eGFR result with date and units',
      '8.2%',
      'Synthetic demonstration',
      'verified before export',
      'PDF itself is not digitally signed',
      'https://clinicaltrials.gov/study/NCT12345678',
    ])
      expect(pdf.text).toContain(phrase);
    expect(pdf.text.replace(/\s/g, '')).toContain('eGFR≥60mL/min/1.73m²;α≤β');
    expect(pdf.text.replace(/\s/g, '')).toContain('Measuredconcentrationinμmol/L');
    expect(pdf.text).not.toContain(report.model);
  });
  it('paginates lengthy findings without dropping the final evidence or mixing sources from another patient', async () => {
    const run = completedRun();
    const report = run.report!;
    report.trials[0].source = 'provided';
    report.trials[0].sourceUrl = null;
    report.profile.ageYears = null;
    report.profile.conditions = [];
    report.results[0].findings = Array.from({ length: 12 }, (_, n) => ({
      criterionId: `long-criterion:${n}`,
      status: 'met' as const,
      explanation: `${n + 1}: ` + 'Evidence needs careful study-team assessment. '.repeat(30),
      evidence: [
        {
          sourceId: 'text:1',
          quote: n === 11 ? 'FINAL EVIDENCE PRESERVED' : 'Quoted patient information',
        },
      ],
      missingInformation: [],
    }));
    const pdf = await readPdf(
      await ReportHelpers.renderAgentReport(
        { report, receipt: run.receipt! },
        { ...patient, id: 'different' },
      ),
    );
    expect(pdf.pages.length).toBeGreaterThan(6);
    expect(pdf.text).toContain('FINAL EVIDENCE PRESERVED');
    expect(pdf.text).toContain('Not documented');
    expect(pdf.text).toContain('No conditions extracted');
    expect(pdf.text).toContain('No missing-information requests');
    expect(pdf.text).toContain('[1] Original source unavailable');
    expect(pdf.text).not.toContain('Patient summary, line 1');
    expect(pdf.text).toContain('could not be verified before export');
    expect(pdf.text).toContain('Protocol supplied by the user.');
  }, 20000);
});
