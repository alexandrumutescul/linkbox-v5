import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { hasProductionBuild, startProductionServer, type ProductionServerHandle } from './helpers.js';

const TOKEN = 'e2e-token';

describe.skipIf(!hasProductionBuild())('single-process production server', () => {
  let tempDir: string;
  let server: ProductionServerHandle;

  beforeAll(async () => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'linkbox-e2e-'));
    server = await startProductionServer({
      env: {
        LINKBOX_API_TOKEN: TOKEN,
        LINKBOX_DATABASE_PATH: path.join(tempDir, 'linkbox.sqlite')
      }
    });
  }, 15_000);

  afterAll(async () => {
    await server?.stop();
    fs.rmSync(tempDir, { recursive: true, force: true });
  });

  it('/ serves the SPA', async () => {
    const response = await fetch(`${server.baseUrl}/`);
    const html = await response.text();

    expect(response.status).toBe(200);
    expect(response.headers.get('content-type')).toContain('text/html');
    expect(html).toContain('<div id="root">');
  });

  it('/bookmarks falls back to the SPA', async () => {
    const response = await fetch(`${server.baseUrl}/bookmarks`);
    const html = await response.text();

    expect(response.status).toBe(200);
    expect(response.headers.get('content-type')).toContain('text/html');
    expect(html).toContain('/assets/main.js');
    expect(html).toContain('/assets/index.css');
  });

  it('/api/health returns JSON without authentication', async () => {
    const response = await fetch(`${server.baseUrl}/api/health`);
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(response.headers.get('content-type')).toContain('application/json');
    expect(body.status).toBe('healthy');
    expect(body.service).toBe('Linkbox');
  });

  it('/api/bookmarks remains a token-protected API endpoint', async () => {
    const unauthenticated = await fetch(`${server.baseUrl}/api/bookmarks`);
    expect(unauthenticated.status).toBe(401);
    expect(unauthenticated.headers.get('content-type')).toContain('application/json');

    const authenticated = await fetch(`${server.baseUrl}/api/bookmarks`, {
      headers: { Authorization: `Bearer ${TOKEN}` }
    });
    const body = await authenticated.json();

    expect(authenticated.status).toBe(200);
    expect(authenticated.headers.get('content-type')).toContain('application/json');
    expect(body).toHaveProperty('data');
  });
});
