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
        'src/features/wallet/**/*.{ts,tsx}',
        'src/features/preloader/**/*.{ts,tsx}',
        'src/hooks/*.ts',
        'src/helpers/*-helpers.ts',
      ],
      thresholds: { lines: 95, functions: 90, branches: 85, statements: 95 },
    },
  },
});
