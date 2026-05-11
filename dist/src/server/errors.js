export class LinkboxError extends Error {
    code;
    cause;
    constructor(code, message, options = {}) {
        super(message);
        this.name = 'LinkboxError';
        this.code = code;
        this.cause = options.cause;
    }
}
export class RepositoryError extends LinkboxError {
    constructor(message, options = {}) {
        super('REPOSITORY_ERROR', message, options);
        this.name = 'RepositoryError';
    }
}
export class ValidationFailure extends LinkboxError {
    constructor(message, options = {}) {
        super('VALIDATION_ERROR', message, options);
        this.name = 'ValidationFailure';
    }
}
export function assertNonEmptyString(value, fieldName) {
    const normalized = value.trim();
    if (normalized.length === 0) {
        throw new ValidationFailure(`${fieldName} must not be empty`);
    }
    return normalized;
}
