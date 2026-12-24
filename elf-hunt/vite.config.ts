import { defineConfig } from 'vitest/config';
export default defineConfig({
  base: './',
  build: { target: 'es2022', chunkSizeWarningLimit: 1500, assetsInlineLimit: 1e6 },
  test: { include: ['tests/**/*.test.ts'], environment: 'node', testTimeout: 20000 },
});
