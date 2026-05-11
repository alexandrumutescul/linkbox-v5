export function sendSuccess(response, data, statusCode = 200) {
    return response.status(statusCode).json({ data });
}
export function sendError(response, statusCode, code, message, details) {
    const payload = {
        error: details === undefined ? { code, message } : { code, message, details }
    };
    return response.status(statusCode).json(payload);
}
export function sendValidationError(response, details) {
    return sendError(response, 400, 'VALIDATION_ERROR', 'Request validation failed.', details);
}
export function sendUnauthorized(response, message = 'Bearer token is required.') {
    return sendError(response, 401, 'UNAUTHORIZED', message);
}
export function sendNotFound(response, message = 'Resource not found.') {
    return sendError(response, 404, 'NOT_FOUND', message);
}
export function sendInternalError(response) {
    return sendError(response, 500, 'INTERNAL_ERROR', 'An unexpected error occurred.');
}
