import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    globals: true,
    root: './',
    include: ['**/*.e2e-spec.ts'],
    // Las pruebas e2e comparten una sola base de datos y cada archivo aplica
    // las migraciones al arrancar: se ejecutan una tras otra para evitar carreras.
    fileParallelism: false,
  },
});