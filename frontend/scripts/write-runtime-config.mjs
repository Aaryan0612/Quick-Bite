import { writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

const apiBaseUrl = (process.env.API_BASE_URL || 'http://localhost:8080/api/v1').replace(/\/+$/, '');
if (process.env.CI && !apiBaseUrl.startsWith('https://')) {
  throw new Error('Production builds require API_BASE_URL to use HTTPS.');
}

const config = `window.__QUICKBITE_CONFIG__ = { apiBaseUrl: ${JSON.stringify(apiBaseUrl)} };\n`;
await writeFile(resolve('src/assets/runtime-config.js'), config, 'utf8');
