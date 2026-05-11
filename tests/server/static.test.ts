import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import express from 'express';
import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { sendNotFound } from '../../src/server/http/responses.js';
import { createProductionStaticMiddleware } from '../../src/server/static.js';

let tempDir: string;
let clientDist: string;

function createStaticTestApp(): express.Express {
  const app = express();
  app.use('/api', (_request, response) => {
    sendNotFound(response, 'API route not found.');
  });
  app.use(...createProductionStaticMiddleware({ clientDist }));
  return app;
}

beforeEach(() => {
  tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'linkbox-static-'));
  clientDist = path.join(tempDir, 'client');
  fs.mkdirSync(path.join(clientDist, 'assets'), { recursive: true });
  fs.writeFileSync(
    path.join(clientDist, 'index.html'),
    '<!doctype html><html><head><title>Linkbox</title></head><body><div id="root"></div><script type="module" src="/assets/main.js"></script></body></html>'
  );
  fs.writeFileSync(path.join(clientDist, 'assets', 'main.js'), 'console.log("linkbox");');
});

afterEach(() => {
  fs.rmSync(tempDir, { recursive: true, force: true });
});

describe('production static serving', () => {
  it('serves the built SPA for the root route', async () => {
    const response = await request(createStaticTestApp()).get('/').expect(200);

    expect(response.headers['content-type']).toContain('text/html');
    expect(response.text).toContain('<title>Linkbox</title>');
  });

  it('falls back to index.html for SPA deep links', async () => {
    const response = await request(createStaticTestApp()).get('/bookmarks').expect(200);

    expect(response.headers['content-type']).toContain('text/html');
    expect(response.text).toContain('/assets/main.js');
  });

  it('serves assets from /assets with immutable cache headers', async () => {
    const response = await request(createStaticTestApp()).get('/assets/main.js').expect(200);

    expect(response.headers['content-type']).toContain('javascript');
    expect(response.headers['cache-control']).toContain('max-age=31536000');
    expect(response.headers['cache-control']).toContain('immutable');
    expect(response.text).toContain('linkbox');
  });

  it('preserves JSON 404 behavior for unmatched API routes', async () => {
    const response = await request(createStaticTestApp()).get('/api/missing').expect(404);

    expect(response.headers['content-type']).toContain('application/json');
    expect(response.body).toEqual({
      error: {
        code: 'NOT_FOUND',
        message: 'API route not found.'
      }
    });
  });
});
