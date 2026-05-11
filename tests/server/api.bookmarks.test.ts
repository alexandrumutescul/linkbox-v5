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
  tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'linkbox-api-bookmarks-'));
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

describe('bookmark CRUD API', () => {
  it('creates and lists bookmarks', async () => {
    const app = await createApp();

    const createResponse = await auth(request(app).post('/api/bookmarks'))
      .send({ title: 'SQLite Guide', url: 'https://example.com/sqlite', description: 'Database docs', tags: ['Docs'] })
      .expect(201);

    expect(createResponse.body.data).toEqual(
      expect.objectContaining({
        id: expect.any(Number),
        title: 'SQLite Guide',
        url: 'https://example.com/sqlite',
        description: 'Database docs',
        tags: ['Docs'],
        createdAt: expect.any(String),
        updatedAt: expect.any(String)
      })
    );

    const listResponse = await auth(request(app).get('/api/bookmarks')).expect(200);

    expect(listResponse.body.data).toHaveLength(1);
    expect(listResponse.body.data[0].title).toBe('SQLite Guide');
  });

  it('patches bookmark title and tags, then deletes it', async () => {
    const app = await createApp();
    const created = await auth(request(app).post('/api/bookmarks'))
      .send({ title: 'Original', url: 'https://example.com/original', tags: ['Old'] })
      .expect(201);

    const id = created.body.data.id;
    const patched = await auth(request(app).patch(`/api/bookmarks/${id}`))
      .send({ title: 'Updated title', tags: ['New', 'Docs'] })
      .expect(200);

    expect(patched.body.data).toEqual(
      expect.objectContaining({
        id,
        title: 'Updated title',
        tags: expect.arrayContaining(['New', 'Docs'])
      })
    );

    await auth(request(app).delete(`/api/bookmarks/${id}`)).expect(200, { data: { deleted: true } });

    const listResponse = await auth(request(app).get('/api/bookmarks')).expect(200);
    expect(listResponse.body.data).toEqual([]);
  });

  it('returns not found for missing bookmarks', async () => {
    const app = await createApp();

    const patchResponse = await auth(request(app).patch('/api/bookmarks/9999')).send({ title: 'Nope' }).expect(404);
    expect(patchResponse.body.error.code).toBe('NOT_FOUND');

    const deleteResponse = await auth(request(app).delete('/api/bookmarks/9999')).expect(404);
    expect(deleteResponse.body.error.code).toBe('NOT_FOUND');
  });

  it('returns validation failures for invalid payloads and params', async () => {
    const app = await createApp();

    const invalidCreate = await auth(request(app).post('/api/bookmarks')).send({ title: '', url: 'not-a-url' }).expect(400);
    expect(invalidCreate.body.error.code).toBe('VALIDATION_ERROR');

    const invalidPatch = await auth(request(app).patch('/api/bookmarks/not-a-number')).send({ title: 'Valid' }).expect(400);
    expect(invalidPatch.body.error.code).toBe('VALIDATION_ERROR');

    const emptyPatch = await auth(request(app).patch('/api/bookmarks/1')).send({}).expect(400);
    expect(emptyPatch.body.error.code).toBe('VALIDATION_ERROR');
  });
});
