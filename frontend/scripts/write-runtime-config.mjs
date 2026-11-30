import { writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

const rawUrl = (process.env.API_BASE_URL || 'http://localhost:8080/api/v1').replace(/\/+$/, '');
if (process.env.CI && !rawUrl.startsWith('https://')) {
  throw new Error('Production builds require API_BASE_URL to use HTTPS.');
}

const apiBaseUrl = rawUrl.endsWith('/api/v1') ? rawUrl : `${rawUrl}/api/v1`;

const config = `window.__QUICKBITE_CONFIG__ = { apiBaseUrl: ${JSON.stringify(apiBaseUrl)} };\n`;
await writeFile(resolve('src/assets/runtime-config.js'), config, 'utf8');
