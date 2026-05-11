import { rowToBookmark } from './bookmarksRepo.js';
import { normalizeTagName } from './tagsRepo.js';
export function searchBookmarks(database, filters) {
    const clauses = [];
    const parameters = [];
    if (filters.text?.trim()) {
        const pattern = `%${filters.text.trim().toLocaleLowerCase()}%`;
        clauses.push('(lower(bookmarks.title) LIKE ? OR lower(bookmarks.url) LIKE ? OR lower(coalesce(bookmarks.description, \'\')) LIKE ?)');
        parameters.push(pattern, pattern, pattern);
    }
    if (filters.tag?.trim()) {
        clauses.push(`EXISTS (
        SELECT 1
        FROM bookmark_tags
        INNER JOIN tags ON tags.id = bookmark_tags.tag_id
        WHERE bookmark_tags.bookmark_id = bookmarks.id AND tags.normalized_name = ?
      )`);
        parameters.push(normalizeTagName(filters.tag));
    }
    const where = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';
    const rows = database
        .prepare(`SELECT bookmarks.id, bookmarks.title, bookmarks.url, bookmarks.description, bookmarks.created_at, bookmarks.updated_at
       FROM bookmarks
       ${where}
       ORDER BY bookmarks.created_at DESC, bookmarks.id DESC`)
        .all(...parameters);
    return rows.map((row) => rowToBookmark(database, row));
}
export function searchBookmarksByText(database, text) {
    return searchBookmarks(database, { text });
}
export function searchBookmarksByTag(database, tag) {
    return searchBookmarks(database, { tag });
}
