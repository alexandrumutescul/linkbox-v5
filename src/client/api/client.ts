import type { ApiErrorResponse, BookmarkDto, BookmarkListResponse } from '../../shared/api';

export type Bookmark = BookmarkDto;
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

function normalizeHttpError(response: Response, payload: unknown): LinkboxApiError {
  if (response.status === 401 || response.status === 403) {
    return new LinkboxApiError(
      'UNAUTHORIZED',
      `${getErrorMessage(payload, 'Authentication failed.')} Replace your personal API token to continue.`,
      { status: response.status, isAuthError: true }
    );
  }

  return new LinkboxApiError(
    'SERVER_ERROR',
    getErrorMessage(payload, 'Linkbox could not load bookmarks. Please try again.'),
    { status: response.status }
  );
}

export async function fetchBookmarks(token: string): Promise<Bookmark[]> {
  let response: Response;

  try {
    response = await fetch('/api/bookmarks', {
      method: 'GET',
      headers: {
        Accept: 'application/json',
        Authorization: `Bearer ${token}`
      }
    });
  } catch {
    throw new LinkboxApiError('NETWORK_ERROR', 'Network error. Check your connection and try again.');
  }

  const payload = await parseJson(response);

  if (!response.ok) {
    throw normalizeHttpError(response, payload);
  }

  const data = (payload as Partial<BookmarkListResponse> | null)?.data;

  if (!Array.isArray(data)) {
    throw new LinkboxApiError('INVALID_RESPONSE', 'The bookmark API returned an unexpected response.');
  }

  return data;
}
