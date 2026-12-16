// Genera src/app/core/build-info.ts con la versión, el commit y la URL del backend.
// Se ejecuta automáticamente antes de start, build, lint y test (ver package.json).
import { execSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';

const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));

function gitCommit() {
  try {
    return execSync('git rev-parse --short HEAD', { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim();
  } catch {
    return 'dev';
  }
}

const version = process.env.APP_VERSION || pkg.version;
const commit = process.env.GIT_COMMIT || gitCommit();
// Desarrollo y Docker: '/api' (proxy). Producción: URL absoluta de API_URL.
const apiUrl = (process.env.API_URL || '/api').replace(/\/+$/, '');

const content = `// ARCHIVO GENERADO por scripts/generate-build-info.mjs. No editar ni subir a Git.
export const BUILD_INFO = {
  pages: ${process.env.PAGES === "true"},
  version: ${JSON.stringify(version)},
  commit: ${JSON.stringify(commit)},
  apiUrl: ${JSON.stringify(apiUrl)},
} as const;
`;
writeFileSync(new URL('../src/app/core/build-info.ts', import.meta.url), content);
console.log(`build-info: v${version} @ ${commit} -> ${apiUrl}`);
