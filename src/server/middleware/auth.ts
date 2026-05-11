import type { NextFunction, Request, Response } from 'express';
import { sendUnauthorized } from '../http/responses.js';

export function requireBearerToken(request: Request, response: Response, next: NextFunction): void {
  const configuredToken = process.env.LINKBOX_API_TOKEN?.trim();

  if (!configuredToken) {
    sendUnauthorized(response, 'Server API token is not configured.');
    return;
  }

  const authorization = request.header('authorization');

  if (!authorization) {
    sendUnauthorized(response, 'Authorization header with bearer token is required.');
    return;
  }

  const [scheme, token, ...extra] = authorization.split(/\s+/);

  if (scheme !== 'Bearer' || !token || extra.length > 0) {
    sendUnauthorized(response, 'Authorization header must use the Bearer scheme.');
    return;
  }

  if (token !== configuredToken) {
    sendUnauthorized(response, 'Bearer token is invalid.');
    return;
  }

  next();
}
