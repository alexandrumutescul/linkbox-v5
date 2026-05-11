import express from 'express';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { sendInternalError, sendNotFound, sendValidationError } from './http/responses.js';
import { requireBearerToken } from './middleware/auth.js';
import { createBookmarksRouter } from './routes/bookmarks.js';
import { createHealthRouter } from './routes/health.js';
const __dirname = path.dirname(fileURLToPath(import.meta.url));
export async function createApp() {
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
    }
    else if (isProduction) {
        const clientDist = path.resolve(__dirname, '../../client');
        app.use('/assets', express.static(path.join(clientDist, 'assets')));
        app.get('*', (_request, response) => {
            response.type('html').send(renderHtml());
        });
    }
    else {
        const vite = await import('vite').then(({ createServer }) => createServer({
            server: { middlewareMode: true },
            appType: 'custom'
        }));
        app.use(vite.middlewares);
        app.get('*', async (request, response, next) => {
            try {
                const html = await vite.transformIndexHtml(request.originalUrl, renderHtml('/src/client/main.tsx'));
                response.status(200).type('html').send(html);
            }
            catch (error) {
                vite.ssrFixStacktrace(error);
                next(error);
            }
        });
    }
    app.use((error, _request, response, _next) => {
        if (error instanceof SyntaxError && 'body' in error) {
            sendValidationError(response, [{ path: 'body', message: 'Request body must be valid JSON.' }]);
            return;
        }
        console.error(error);
        sendInternalError(response);
    });
    return app;
}
function renderHtml(entry = '/assets/main.js') {
    return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Linkbox</title>
    ${entry.startsWith('/assets/') ? '<link rel="stylesheet" href="/assets/styles.css" />' : ''}
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="${entry}"></script>
  </body>
</html>`;
}
