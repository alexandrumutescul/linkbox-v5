import { listTagsForBookmark, replaceBookmarkTags } from './tagsRepo.js';
import { RepositoryError, assertNonEmptyString } from '../errors.js';
function normalizeBookmarkInput(input) {
    return {
        title: assertNonEmptyString(input.title, 'title'),
        url: assertNonEmptyString(input.url, 'url'),
        description: input.description?.trim() ? input.description.trim() : null,
        tags: input.tags ?? []
    };
}
export function rowToBookmark(database, row) {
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
export function createBookmark(database, input, now = new Date().toISOString()) {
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
    }
    catch (error) {
        if (error instanceof RepositoryError) {
            throw error;
        }
        throw new RepositoryError('Failed to create bookmark', { cause: error });
    }
}
export function getBookmarkById(database, id) {
    const row = database
        .prepare('SELECT id, title, url, description, created_at, updated_at FROM bookmarks WHERE id = ?')
        .get(id);
    return row ? rowToBookmark(database, row) : undefined;
}
export function listBookmarks(database) {
    const rows = database
        .prepare('SELECT id, title, url, description, created_at, updated_at FROM bookmarks ORDER BY created_at DESC, id DESC')
        .all();
    return rows.map((row) => rowToBookmark(database, row));
}
export function updateBookmark(database, id, input, now = new Date().toISOString()) {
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
export function deleteBookmark(database, id) {
    const result = database.prepare('DELETE FROM bookmarks WHERE id = ?').run(id);
    return result.changes > 0;
}
