export type ServerErrorCode =
  | 'REPOSITORY_ERROR'
  | 'VALIDATION_ERROR'
  | 'NOT_FOUND'
  | 'DATABASE_CONNECTION_ERROR'
  | 'DATABASE_MIGRATION_ERROR';

export class LinkboxError extends Error {
  readonly code: ServerErrorCode;
  readonly cause?: unknown;

  constructor(code: ServerErrorCode, message: string, options: { cause?: unknown } = {}) {
    super(message);
    this.name = 'LinkboxError';
    this.code = code;
    this.cause = options.cause;
  }
}

export class RepositoryError extends LinkboxError {
  constructor(message: string, options: { cause?: unknown } = {}) {
    super('REPOSITORY_ERROR', message, options);
    this.name = 'RepositoryError';
  }
}

export class ValidationFailure extends LinkboxError {
  constructor(message: string, options: { cause?: unknown } = {}) {
    super('VALIDATION_ERROR', message, options);
    this.name = 'ValidationFailure';
  }
}

export function assertNonEmptyString(value: string, fieldName: string): string {
  const normalized = value.trim();

  if (normalized.length === 0) {
    throw new ValidationFailure(`${fieldName} must not be empty`);
  }

  return normalized;
}
