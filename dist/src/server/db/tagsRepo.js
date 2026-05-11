import { RepositoryError, assertNonEmptyString } from '../errors.js';
export function normalizeTagName(name) {
    return assertNonEmptyString(name, 'tag name').replace(/\s+/g, ' ').toLocaleLowerCase();
}
export function displayTagName(name) {
    return assertNonEmptyString(name, 'tag name').replace(/\s+/g, ' ');
}
export function rowToTag(row) {
    return {
        id: row.id,
        name: row.name,
        normalizedName: row.normalized_name,
        createdAt: row.created_at
    };
}
export function createTag(database, name, now = new Date().toISOString()) {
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
    }
    catch (error) {
        if (error instanceof RepositoryError) {
            throw error;
        }
        throw new RepositoryError('Failed to create tag', { cause: error });
    }
}
export function findTagByNormalizedName(database, normalizedName) {
    const row = database
        .prepare('SELECT id, name, normalized_name, created_at FROM tags WHERE normalized_name = ?')
        .get(normalizedName);
    return row ? rowToTag(row) : undefined;
}
export function findTagByName(database, name) {
    return findTagByNormalizedName(database, normalizeTagName(name));
}
export function listTags(database) {
    const rows = database
        .prepare('SELECT id, name, normalized_name, created_at FROM tags ORDER BY normalized_name ASC')
        .all();
    return rows.map(rowToTag);
}
export function listTagsForBookmark(database, bookmarkId) {
    const rows = database
        .prepare(`SELECT tags.id, tags.name, tags.normalized_name, tags.created_at
       FROM tags
       INNER JOIN bookmark_tags ON bookmark_tags.tag_id = tags.id
       WHERE bookmark_tags.bookmark_id = ?
       ORDER BY tags.normalized_name ASC`)
        .all(bookmarkId);
    return rows.map(rowToTag);
}
export function attachTagToBookmark(database, bookmarkId, tagName) {
    const tag = createTag(database, tagName);
    database.prepare('INSERT OR IGNORE INTO bookmark_tags (bookmark_id, tag_id) VALUES (?, ?)').run(bookmarkId, tag.id);
    return tag;
}
export function replaceBookmarkTags(database, bookmarkId, tagNames) {
    database.prepare('DELETE FROM bookmark_tags WHERE bookmark_id = ?').run(bookmarkId);
    const uniqueTagNames = [...new Map(tagNames.map((tagName) => [normalizeTagName(tagName), tagName])).values()];
    return uniqueTagNames.map((tagName) => attachTagToBookmark(database, bookmarkId, tagName));
}
