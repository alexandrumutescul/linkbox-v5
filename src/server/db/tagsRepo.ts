import type { LinkboxDatabase } from './connection.js';
import { RepositoryError, assertNonEmptyString } from '../errors.js';

export interface TagRecord {
  id: number;
  name: string;
  normalizedName: string;
  createdAt: string;
}

interface TagRow {
  id: number;
  name: string;
  normalized_name: string;
  created_at: string;
}

export function normalizeTagName(name: string): string {
  return assertNonEmptyString(name, 'tag name').replace(/\s+/g, ' ').toLocaleLowerCase();
}

export function displayTagName(name: string): string {
  return assertNonEmptyString(name, 'tag name').replace(/\s+/g, ' ');
}

export function rowToTag(row: TagRow): TagRecord {
  return {
    id: row.id,
    name: row.name,
    normalizedName: row.normalized_name,
    createdAt: row.created_at
  };
}

export function createTag(database: LinkboxDatabase, name: string, now = new Date().toISOString()): TagRecord {
  const displayName = displayTagName(name);
  const normalizedName = normalizeTagName(displayName);

  try {
    database
      .prepare('INSERT OR IGNORE INTO tags (name, normalized_name, created_at) VALUES (?, ?, ?)')
      .run(displayName, normalizedName, now);

    const tag = findTagByNormalizedName(database, normalizedName);

    if (!tag) {
      throw new RepositoryError(`Failed to create tag ${displayName}`);
    }

    return tag;
  } catch (error) {
    if (error instanceof RepositoryError) {
      throw error;
    }

    throw new RepositoryError('Failed to create tag', { cause: error });
  }
}

export function findTagByNormalizedName(database: LinkboxDatabase, normalizedName: string): TagRecord | undefined {
  const row = database
    .prepare('SELECT id, name, normalized_name, created_at FROM tags WHERE normalized_name = ?')
    .get(normalizedName) as TagRow | undefined;

  return row ? rowToTag(row) : undefined;
}

export function findTagByName(database: LinkboxDatabase, name: string): TagRecord | undefined {
  return findTagByNormalizedName(database, normalizeTagName(name));
}

export function listTags(database: LinkboxDatabase): TagRecord[] {
  const rows = database
    .prepare('SELECT id, name, normalized_name, created_at FROM tags ORDER BY normalized_name ASC')
    .all() as TagRow[];

  return rows.map(rowToTag);
}

export function listTagsForBookmark(database: LinkboxDatabase, bookmarkId: number): TagRecord[] {
  const rows = database
    .prepare(
      `SELECT tags.id, tags.name, tags.normalized_name, tags.created_at
       FROM tags
       INNER JOIN bookmark_tags ON bookmark_tags.tag_id = tags.id
       WHERE bookmark_tags.bookmark_id = ?
       ORDER BY tags.normalized_name ASC`
    )
    .all(bookmarkId) as TagRow[];

  return rows.map(rowToTag);
}

export function attachTagToBookmark(database: LinkboxDatabase, bookmarkId: number, tagName: string): TagRecord {
  const tag = createTag(database, tagName);
  database.prepare('INSERT OR IGNORE INTO bookmark_tags (bookmark_id, tag_id) VALUES (?, ?)').run(bookmarkId, tag.id);
  return tag;
}

export function replaceBookmarkTags(database: LinkboxDatabase, bookmarkId: number, tagNames: string[]): TagRecord[] {
  database.prepare('DELETE FROM bookmark_tags WHERE bookmark_id = ?').run(bookmarkId);

  const uniqueTagNames = [...new Map(tagNames.map((tagName) => [normalizeTagName(tagName), tagName])).values()];
  return uniqueTagNames.map((tagName) => attachTagToBookmark(database, bookmarkId, tagName));
}
