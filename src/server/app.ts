import express, { type Express } from 'express';
import { createServer as createViteServer } from 'vite';
import { sendInternalError, sendNotFound, sendValidationError } from './http/responses.js';
import { requireBearerToken } from './middleware/auth.js';
import { createBookmarksRouter } from './routes/bookmarks.js';
import { createHealthRouter } from './routes/health.js';
import { createProductionStaticMiddleware } from './static.js';

export async function createApp(): Promise<Express> {
  const app = express();
  const isProduction = process.env.NODE_ENV === 'production';
  const includeClient = process.env.NODE_ENV !== 'test';

  app.use(express.json());
  app.use('/api/health', createHealthRouter());
  app.use('/api/bookmarks', requireBearerToken, createBookmarksRouter());

  app.use('/api', (_request, response) => {
    sendNotFound(response, 'API route not found.');
  });

  if (!includeClient) {
    app.get('*', (_request, response) => {
      sendNotFound(response, 'Route not found.');
    });
  } else if (isProduction) {
    app.use(...createProductionStaticMiddleware());
  } else {
    const vite = await createViteServer({ server: { middlewareMode: true }, appType: 'spa' });
    app.use(vite.middlewares);
  }

  app.use((error: unknown, _request: express.Request, response: express.Response, _next: express.NextFunction) => {
    if (error instanceof SyntaxError && 'body' in error) {
      sendValidationError(response, [{ path: 'body', message: 'Request body must be valid JSON.' }]);
      return;
    }

    console.error(error);
    sendInternalError(response);
  });

  return app;
}
