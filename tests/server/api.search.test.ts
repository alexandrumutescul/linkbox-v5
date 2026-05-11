import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../../src/server/app.js';
import { closeDatabase, type LinkboxDatabase } from '../../src/server/db/connection.js';
import { initializeDatabase } from '../../src/server/db/migrate.js';

const token = 'test-token';
let tempDir: string;
let database: LinkboxDatabase;
let previousToken: string | undefined;

function auth(requestBuilder: request.Test): request.Test {
  return requestBuilder.set('Authorization', `Bearer ${token}`);
}

beforeEach(() => {
  previousToken = process.env.LINKBOX_API_TOKEN;
  process.env.LINKBOX_API_TOKEN = token;
  tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'linkbox-api-search-'));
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

describe('bookmark search API', () => {
  it('returns only free-text matches', async () => {
    const app = await createApp();
    await auth(request(app).post('/api/bookmarks'))
      .send({ title: 'React Reference', url: 'https://react.dev', description: 'UI docs', tags: ['Docs'] })
      .expect(201);
    await auth(request(app).post('/api/bookmarks'))
      .send({ title: 'SQLite Notes', url: 'https://sqlite.org', description: 'Database', tags: ['Docs'] })
      .expect(201);

    const response = await auth(request(app).get('/api/bookmarks?q=react')).expect(200);

    expect(response.body.data.map((bookmark: { title: string }) => bookmark.title)).toEqual(['React Reference']);
  });

  it('returns only tag-filter matches', async () => {
    const app = await createApp();
    await auth(request(app).post('/api/bookmarks'))
      .send({ title: 'React Reference', url: 'https://react.dev', tags: ['Frontend', 'Docs'] })
      .expect(201);
    await auth(request(app).post('/api/bookmarks'))
      .send({ title: 'SQLite Notes', url: 'https://sqlite.org', tags: ['Database'] })
      .expect(201);

    const response = await auth(request(app).get('/api/bookmarks?tag=docs')).expect(200);

    expect(response.body.data.map((bookmark: { title: string }) => bookmark.title)).toEqual(['React Reference']);
  });

  it('combines text search and tag filters', async () => {
    const app = await createApp();
    await auth(request(app).post('/api/bookmarks'))
      .send({ title: 'React API', url: 'https://react.dev/reference', tags: ['Docs'] })
      .expect(201);
    await auth(request(app).post('/api/bookmarks'))
      .send({ title: 'React Tutorial', url: 'https://example.com/react', tags: ['Learning'] })
      .expect(201);

    const response = await auth(request(app).get('/api/bookmarks?q=react&tag=docs')).expect(200);

    expect(response.body.data.map((bookmark: { title: string }) => bookmark.title)).toEqual(['React API']);
  });
});
