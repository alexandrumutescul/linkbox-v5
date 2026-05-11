import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../../src/server/app.js';
import { closeDatabase, type LinkboxDatabase } from '../../src/server/db/connection.js';
import { initializeDatabase } from '../../src/server/db/migrate.js';

let tempDir: string;
let database: LinkboxDatabase;
let previousToken: string | undefined;

beforeEach(() => {
  previousToken = process.env.LINKBOX_API_TOKEN;
  process.env.LINKBOX_API_TOKEN = 'test-token';
  tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'linkbox-api-auth-'));
  database = initializeDatabase(path.join(tempDir, 'linkbox.sqlite'));
});

afterEach(() => {
  if (previousToken === undefined) {
    delete process.env.LINKBOX_API_TOKEN;
  } else {
    process.env.LINKBOX_API_TOKEN = previousToken;
  }

  closeDatabase(database);
  fs.rmSync(tempDir, { recursive: true, force: true });
});

describe('API bearer authentication', () => {
  it('allows unauthenticated health checks', async () => {
    const app = await createApp();

    const response = await request(app).get('/api/health').expect(200);

    expect(response.body).toEqual(
      expect.objectContaining({
        status: 'healthy',
        service: 'Linkbox',
        timestamp: expect.any(String)
      })
    );
  });

  it('rejects missing bearer tokens with a stable JSON error', async () => {
    const app = await createApp();

    const response = await request(app).get('/api/bookmarks').expect(401);

    expect(response.body).toEqual({
      error: {
        code: 'UNAUTHORIZED',
        message: 'Authorization header with bearer token is required.'
      }
    });
  });

  it('rejects malformed authorization headers', async () => {
    const app = await createApp();

    const response = await request(app).get('/api/bookmarks').set('Authorization', 'Token test-token').expect(401);

    expect(response.body.error.code).toBe('UNAUTHORIZED');
  });

  it('rejects wrong bearer tokens', async () => {
    const app = await createApp();

    const response = await request(app).get('/api/bookmarks').set('Authorization', 'Bearer wrong-token').expect(401);

    expect(response.body.error.code).toBe('UNAUTHORIZED');
  });

  it('accepts a valid bearer token', async () => {
    const app = await createApp();

    const response = await request(app).get('/api/bookmarks').set('Authorization', 'Bearer test-token').expect(200);

    expect(response.body).toEqual({ data: [] });
  });
});
