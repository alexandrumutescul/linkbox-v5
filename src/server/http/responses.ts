import type { Response } from 'express';
import type { ApiErrorCode, ApiErrorResponse, ApiSuccessResponse } from '../../shared/api.js';

export function sendSuccess<T>(response: Response, data: T, statusCode = 200): Response<ApiSuccessResponse<T>> {
  return response.status(statusCode).json({ data });
}

export function sendError(
  response: Response,
  statusCode: number,
  code: ApiErrorCode,
  message: string,
  details?: unknown
): Response<ApiErrorResponse> {
  const payload: ApiErrorResponse = {
    error: details === undefined ? { code, message } : { code, message, details }
  };

  return response.status(statusCode).json(payload);
}

export function sendValidationError(response: Response, details?: unknown): Response<ApiErrorResponse> {
  return sendError(response, 400, 'VALIDATION_ERROR', 'Request validation failed.', details);
}

export function sendUnauthorized(response: Response, message = 'Bearer token is required.'): Response<ApiErrorResponse> {
  return sendError(response, 401, 'UNAUTHORIZED', message);
}

export function sendNotFound(response: Response, message = 'Resource not found.'): Response<ApiErrorResponse> {
  return sendError(response, 404, 'NOT_FOUND', message);
}

export function sendInternalError(response: Response): Response<ApiErrorResponse> {
  return sendError(response, 500, 'INTERNAL_ERROR', 'An unexpected error occurred.');
}
