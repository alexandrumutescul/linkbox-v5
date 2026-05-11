import type {
  ApiErrorResponse,
  BookmarkDto,
  BookmarkListResponse,
  BookmarkResponse,
  CreateBookmarkRequest,
  DeleteBookmarkResponse,
  PatchBookmarkRequest
} from '../../shared/api';

export type Bookmark = BookmarkDto;
export type CreateBookmarkInput = CreateBookmarkRequest;
export type UpdateBookmarkInput = PatchBookmarkRequest;
export type ApiFailureCode = 'UNAUTHORIZED' | 'NETWORK_ERROR' | 'SERVER_ERROR' | 'INVALID_RESPONSE';

export class LinkboxApiError extends Error {
  readonly code: ApiFailureCode;
  readonly status?: number;
  readonly isAuthError: boolean;

  constructor(code: ApiFailureCode, message: string, options: { status?: number; isAuthError?: boolean } = {}) {
    super(message);
    this.name = 'LinkboxApiError';
    this.code = code;
    this.status = options.status;
    this.isAuthError = options.isAuthError ?? code === 'UNAUTHORIZED';
  }
}

async function parseJson(response: Response): Promise<unknown> {
  try {
    return await response.json();
  } catch {
    return null;
  }
}

function getErrorMessage(payload: unknown, fallback: string): string {
  const error = (payload as Partial<ApiErrorResponse> | null)?.error;
  return typeof error?.message === 'string' && error.message.trim() ? error.message : fallback;
}

function normalizeHttpError(response: Response, payload: unknown, fallback = 'Linkbox could not complete the request. Please try again.'): LinkboxApiError {
  if (response.status === 401 || response.status === 403) {
    return new LinkboxApiError(
      'UNAUTHORIZED',
      `${getErrorMessage(payload, 'Authentication failed.')} Replace your personal API token to continue.`,
      { status: response.status, isAuthError: true }
    );
  }

  return new LinkboxApiError('SERVER_ERROR', getErrorMessage(payload, fallback), { status: response.status });
}

async function requestJson<T>(
  path: string,
  token: string,
  options: { method: string; body?: unknown; fallbackError?: string }
): Promise<T> {
  let response: Response;

  try {
    response = await fetch(path, {
      method: options.method,
      headers: {
        Accept: 'application/json',
        Authorization: `Bearer ${token}`,
        ...(options.body === undefined ? {} : { 'Content-Type': 'application/json' })
      },
      ...(options.body === undefined ? {} : { body: JSON.stringify(options.body) })
    });
  } catch {
    throw new LinkboxApiError('NETWORK_ERROR', 'Network error. Check your connection and try again.');
  }

  const payload = await parseJson(response);

  if (!response.ok) {
    throw normalizeHttpError(response, payload, options.fallbackError);
  }

  return payload as T;
}

function readBookmark(payload: unknown): Bookmark {
  const data = (payload as Partial<BookmarkResponse> | null)?.data;

  if (!data || typeof data !== 'object' || !Array.isArray((data as Bookmark).tags)) {
    throw new LinkboxApiError('INVALID_RESPONSE', 'The bookmark API returned an unexpected response.');
  }

  return data as Bookmark;
}

export async function fetchBookmarks(token: string): Promise<Bookmark[]> {
  const payload = await requestJson<unknown>('/api/bookmarks', token, {
    method: 'GET',
    fallbackError: 'Linkbox could not load bookmarks. Please try again.'
  });
  const data = (payload as Partial<BookmarkListResponse> | null)?.data;

  if (!Array.isArray(data)) {
    throw new LinkboxApiError('INVALID_RESPONSE', 'The bookmark API returned an unexpected response.');
  }

  return data;
}

export async function createBookmark(token: string, bookmark: CreateBookmarkInput): Promise<Bookmark> {
  const payload = await requestJson<unknown>('/api/bookmarks', token, {
    method: 'POST',
    body: bookmark,
    fallbackError: 'Linkbox could not save the bookmark. Please try again.'
  });

  return readBookmark(payload);
}

export async function updateBookmark(token: string, id: number, bookmark: UpdateBookmarkInput): Promise<Bookmark> {
  const payload = await requestJson<unknown>(`/api/bookmarks/${id}`, token, {
    method: 'PATCH',
    body: bookmark,
    fallbackError: 'Linkbox could not update the bookmark. Please try again.'
  });

  return readBookmark(payload);
}

export async function deleteBookmark(token: string, id: number): Promise<void> {
  const payload = await requestJson<unknown>(`/api/bookmarks/${id}`, token, {
    method: 'DELETE',
    fallbackError: 'Linkbox could not delete the bookmark. Please try again.'
  });
  const deleted = (payload as Partial<DeleteBookmarkResponse> | null)?.data?.deleted;

  if (deleted !== true) {
    throw new LinkboxApiError('INVALID_RESPONSE', 'The bookmark API returned an unexpected response.');
  }
}
