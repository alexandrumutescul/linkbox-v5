export type ApiErrorCode =
  | 'VALIDATION_ERROR'
  | 'UNAUTHORIZED'
  | 'NOT_FOUND'
  | 'INTERNAL_ERROR';

export interface ApiErrorPayload {
  code: ApiErrorCode;
  message: string;
  details?: unknown;
}

export interface ApiSuccessResponse<T> {
  data: T;
}

export interface ApiErrorResponse {
  error: ApiErrorPayload;
}

export interface BookmarkDto {
  id: number;
  title: string;
  url: string;
  description: string | null;
  tags: string[];
  createdAt: string;
  updatedAt: string;
}

export interface CreateBookmarkRequest {
  title: string;
  url: string;
  description?: string | null;
  tags?: string[];
}

export interface PatchBookmarkRequest {
  title?: string;
  url?: string;
  description?: string | null;
  tags?: string[];
}

export interface BookmarkListQuery {
  q?: string;
  tag?: string;
}

export type BookmarkResponse = ApiSuccessResponse<BookmarkDto>;
export type BookmarkListResponse = ApiSuccessResponse<BookmarkDto[]>;
export type DeleteBookmarkResponse = ApiSuccessResponse<{ deleted: true }>;

export interface HealthResponse {
  status: 'healthy';
  service: 'Linkbox';
  timestamp: string;
}
