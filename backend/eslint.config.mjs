// @ts-check
import eslint from '@eslint/js';
import { defineConfig } from 'eslint/config';
import tseslint from 'typescript-eslint';

export default defineConfig(
  // Carpetas que ESLint no debe revisar (código generado)
  { ignores: ['dist/**', 'coverage/**', 'node_modules/**'] },
  // Reglas básicas recomendadas por ESLint para JavaScript
  eslint.configs.recommended,
  // Reglas recomendadas para TypeScript (detectan errores comunes)
  tseslint.configs.recommended,
);
