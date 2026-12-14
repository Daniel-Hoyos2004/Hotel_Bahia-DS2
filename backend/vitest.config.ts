import { defineConfig } from 'vitest/config';

export default defineConfig({
  // Resuelve los alias de rutas declarados en tsconfig.json
  resolve: { tsconfigPaths: true },
  test: {
    globals: true,
    root: './',
    include: ['**/*.spec.ts'],
    coverage: {
      provider: 'v8',
      include: ['src/**/*.ts'],
      exclude: [
        'src/**/*.spec.ts',
        // Solo arranca la aplicación
        'src/main.ts',
        // SQL: se valida cuando la prueba e2e levanta la app contra una base real
        'src/database/migrations/**',
        // Archivos declarativos: describen estructura con decoradores y no
        // contienen lógica de decisión. Sus reglas se verifican por HTTP en e2e.
        'src/**/*.module.ts',
        'src/**/*.entity.ts',
        'src/**/*.enum.ts',
        'src/**/dto/**',
      ],
      reporter: ['text', 'lcov'],
      // Requisito del enunciado: cobertura de ramas >= 70 % en el backend.
      // Si baja de este umbral, el comando falla y la CI se pone en rojo.
      thresholds: { branches: 70 },
    },
  },
});