import type { LinkboxDatabase } from './connection.js';
import { listTagsForBookmark, replaceBookmarkTags, type TagRecord } from './tagsRepo.js';
import { RepositoryError, assertNonEmptyString } from '../errors.js';

export interface BookmarkInput {
  title: string;
  url: string;
  description?: string | null;
  tags?: string[];
}

export interface BookmarkRecord {
  id: number;
  title: string;
  url: string;
  description: string | null;
  createdAt: string;
  updatedAt: string;
  tags: TagRecord[];
}

interface BookmarkRow {
  id: number;
  title: string;
  url: string;
  description: string | null;
  created_at: string;
  updated_at: string;
}

function normalizeBookmarkInput(input: BookmarkInput): Required<Omit<BookmarkInput, 'description' | 'tags'>> & {
  description: string | null;
  tags: string[];
} {
  return {
    title: assertNonEmptyString(input.title, 'title'),
    url: assertNonEmptyString(input.url, 'url'),
    description: input.description?.trim() ? input.description.trim() : null,
    tags: input.tags ?? []
  };
}

export function rowToBookmark(database: LinkboxDatabase, row: BookmarkRow): BookmarkRecord {
  return {
    id: row.id,
    title: row.title,
    url: row.url,
    description: row.description,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    tags: listTagsForBookmark(database, row.id)
  };
}

export function createBookmark(database: LinkboxDatabase, input: BookmarkInput, now = new Date().toISOString()): BookmarkRecord {
  const bookmark = normalizeBookmarkInput(input);

  try {
    const create = database.transaction(() => {
      const result = database
        .prepare('INSERT INTO bookmarks (title, url, description, created_at, updated_at) VALUES (?, ?, ?, ?, ?)')
        .run(bookmark.title, bookmark.url, bookmark.description, now, now);

      const bookmarkId = Number(result.lastInsertRowid);
      replaceBookmarkTags(database, bookmarkId, bookmark.tags);
      return getBookmarkById(database, bookmarkId);
    });

    const created = create();

    if (!created) {
      throw new RepositoryError('Failed to reload created bookmark');
    }

    return created;
  } catch (error) {
    if (error instanceof RepositoryError) {
      throw error;
    }

    throw new RepositoryError('Failed to create bookmark', { cause: error });
  }
}

export function getBookmarkById(database: LinkboxDatabase, id: number): BookmarkRecord | undefined {
  const row = database
    .prepare('SELECT id, title, url, description, created_at, updated_at FROM bookmarks WHERE id = ?')
    .get(id) as BookmarkRow | undefined;

  return row ? rowToBookmark(database, row) : undefined;
}

export function listBookmarks(database: LinkboxDatabase): BookmarkRecord[] {
  const rows = database
    .prepare('SELECT id, title, url, description, created_at, updated_at FROM bookmarks ORDER BY created_at DESC, id DESC')
    .all() as BookmarkRow[];

  return rows.map((row) => rowToBookmark(database, row));
}

export function updateBookmark(
  database: LinkboxDatabase,
  id: number,
  input: Partial<BookmarkInput>,
  now = new Date().toISOString()
): BookmarkRecord | undefined {
  const existing = getBookmarkById(database, id);

  if (!existing) {
    return undefined;
  }

  const next = normalizeBookmarkInput({
    title: input.title ?? existing.title,
    url: input.url ?? existing.url,
    description: input.description === undefined ? existing.description : input.description,
    tags: input.tags ?? existing.tags.map((tag) => tag.name)
  });

  const update = database.transaction(() => {
    database
      .prepare('UPDATE bookmarks SET title = ?, url = ?, description = ?, updated_at = ? WHERE id = ?')
      .run(next.title, next.url, next.description, now, id);

    replaceBookmarkTags(database, id, next.tags);
    return getBookmarkById(database, id);
  });

  return update();
}

export function deleteBookmark(database: LinkboxDatabase, id: number): boolean {
  const result = database.prepare('DELETE FROM bookmarks WHERE id = ?').run(id);
  return result.changes > 0;
}
