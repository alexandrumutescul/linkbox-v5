import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createBookmark, getBookmarkById, listBookmarks } from '../../src/server/db/bookmarksRepo.js';
import { closeDatabase, type LinkboxDatabase } from '../../src/server/db/connection.js';
import { initializeDatabase } from '../../src/server/db/migrate.js';
import { searchBookmarks, searchBookmarksByTag, searchBookmarksByText } from '../../src/server/db/search.js';
import { listTags } from '../../src/server/db/tagsRepo.js';

let tempDir: string;
let database: LinkboxDatabase;

beforeEach(() => {
  tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'linkbox-repo-'));
  database = initializeDatabase(path.join(tempDir, 'linkbox.sqlite'));
});

afterEach(() => {
  closeDatabase(database);
  fs.rmSync(tempDir, { recursive: true, force: true });
});

describe('bookmark and tag repositories', () => {
  it('persists a bookmark with two normalized tags and reloads all fields', () => {
    const created = createBookmark(
      database,
      {
        title: 'SQLite Persistence Guide',
        url: 'https://example.com/sqlite',
        description: 'Durable local storage notes',
        tags: [' Database ', 'Node']
      },
      '2024-01-02T03:04:05.000Z'
    );

    const reloaded = getBookmarkById(database, created.id);

    expect(reloaded).toEqual({
      id: created.id,
      title: 'SQLite Persistence Guide',
      url: 'https://example.com/sqlite',
      description: 'Durable local storage notes',
      createdAt: '2024-01-02T03:04:05.000Z',
      updatedAt: '2024-01-02T03:04:05.000Z',
      tags: [
        expect.objectContaining({ name: 'Database', normalizedName: 'database' }),
        expect.objectContaining({ name: 'Node', normalizedName: 'node' })
      ]
    });

    expect(listBookmarks(database)).toHaveLength(1);
  });

  it('reuses tag rows when bookmarks share tags with different casing or whitespace', () => {
    createBookmark(database, { title: 'One', url: 'https://one.test', tags: ['Node'] });
    createBookmark(database, { title: 'Two', url: 'https://two.test', tags: [' node '] });

    expect(listTags(database)).toEqual([expect.objectContaining({ name: 'Node', normalizedName: 'node' })]);
  });

  it('filters bookmarks by text and tag name', () => {
    const sqlite = createBookmark(database, {
      title: 'SQLite Notes',
      url: 'https://example.com/sqlite',
      description: 'Durable database bookmarks',
      tags: ['Database', 'Reference']
    });
    createBookmark(database, {
      title: 'React Hooks',
      url: 'https://example.com/react',
      description: 'UI state patterns',
      tags: ['Frontend']
    });

    expect(searchBookmarksByText(database, 'durable').map((bookmark) => bookmark.id)).toEqual([sqlite.id]);
    expect(searchBookmarksByText(database, 'react').map((bookmark) => bookmark.title)).toEqual(['React Hooks']);
    expect(searchBookmarksByTag(database, ' database ').map((bookmark) => bookmark.id)).toEqual([sqlite.id]);
    expect(searchBookmarks(database, { text: 'example.com', tag: 'reference' }).map((bookmark) => bookmark.id)).toEqual([
      sqlite.id
    ]);
  });
});
