import { Router } from 'express';
import { createBookmark, deleteBookmark, updateBookmark } from '../db/bookmarksRepo.js';
import { getActiveDatabase } from '../db/connection.js';
import { searchBookmarks } from '../db/search.js';
import { sendNotFound, sendSuccess, sendValidationError } from '../http/responses.js';
import { bookmarkParamsSchema, bookmarkQuerySchema, createBookmarkSchema, formatZodError, patchBookmarkSchema } from '../http/validation.js';
function toBookmarkDto(record) {
    return {
        id: record.id,
        title: record.title,
        url: record.url,
        description: record.description,
        tags: record.tags.map((tag) => tag.name),
        createdAt: record.createdAt,
        updatedAt: record.updatedAt
    };
}
export function createBookmarksRouter() {
    const router = Router();
    router.post('/', (request, response, next) => {
        try {
            const parsed = createBookmarkSchema.safeParse(request.body);
            if (!parsed.success) {
                sendValidationError(response, formatZodError(parsed.error));
                return;
            }
            const bookmark = createBookmark(getActiveDatabase(), parsed.data);
            sendSuccess(response, toBookmarkDto(bookmark), 201);
        }
        catch (error) {
            next(error);
        }
    });
    router.get('/', (request, response, next) => {
        try {
            const parsed = bookmarkQuerySchema.safeParse(request.query);
            if (!parsed.success) {
                sendValidationError(response, formatZodError(parsed.error));
                return;
            }
            const bookmarks = searchBookmarks(getActiveDatabase(), {
                text: parsed.data.q,
                tag: parsed.data.tag
            }).map(toBookmarkDto);
            sendSuccess(response, bookmarks);
        }
        catch (error) {
            next(error);
        }
    });
    router.patch('/:id', (request, response, next) => {
        try {
            const params = bookmarkParamsSchema.safeParse(request.params);
            const body = patchBookmarkSchema.safeParse(request.body);
            if (!params.success) {
                sendValidationError(response, formatZodError(params.error));
                return;
            }
            if (!body.success) {
                sendValidationError(response, formatZodError(body.error));
                return;
            }
            const bookmark = updateBookmark(getActiveDatabase(), params.data.id, body.data);
            if (!bookmark) {
                sendNotFound(response, 'Bookmark not found.');
                return;
            }
            sendSuccess(response, toBookmarkDto(bookmark));
        }
        catch (error) {
            next(error);
        }
    });
    router.delete('/:id', (request, response, next) => {
        try {
            const params = bookmarkParamsSchema.safeParse(request.params);
            if (!params.success) {
                sendValidationError(response, formatZodError(params.error));
                return;
            }
            const deleted = deleteBookmark(getActiveDatabase(), params.data.id);
            if (!deleted) {
                sendNotFound(response, 'Bookmark not found.');
                return;
            }
            sendSuccess(response, { deleted: true });
        }
        catch (error) {
            next(error);
        }
    });
    return router;
}
