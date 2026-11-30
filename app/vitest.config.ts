import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    environmentOptions: { jsdom: { url: 'http://localhost/workspace', pretendToBeVisual: true } },
    include: ['tests/workspace/**/*.test.{ts,tsx}'],
    setupFiles: ['tests/workspace/setup.ts'],
    restoreMocks: true,
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json-summary'],
      include: [
        'src/features/workspace/**/*.{ts,tsx}',
        'src/helpers/agent-*.ts',
        'src/helpers/patient-input.ts',
        'src/helpers/tab-navigation.ts',
        'src/helpers/report-integrity.ts',
        'src/helpers/download-agent-report.ts',
        'src/helpers/render-agent-report.ts',
        'src/helpers/report-fonts.ts',
        'src/helpers/report-evidence.ts',
        'src/helpers/evidence-chart.ts',
        'src/helpers/evidence-flow.ts',
        'src/helpers/evidence-tooltip.ts',
      ],
      thresholds: { lines: 95, functions: 90, branches: 85, statements: 95 },
    },
  },
});
