import express from 'express';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { createServer as createViteServer } from 'vite';
import { appMetadata } from '../shared/types.js';
import { initializeDatabase } from './db/migrate.js';
const DEFAULT_PORT = 3000;
const __dirname = path.dirname(fileURLToPath(import.meta.url));
export async function createApp() {
    const app = express();
    const isProduction = process.env.NODE_ENV === 'production';
    app.use(express.json());
    app.get('/api/health', (_request, response) => {
        const payload = {
            status: 'healthy',
            service: appMetadata.name,
            timestamp: new Date().toISOString()
        };
        response.status(200).json(payload);
    });
    if (isProduction) {
        const clientDist = path.resolve(__dirname, '../../client');
        app.use('/assets', express.static(path.join(clientDist, 'assets')));
        app.get('*', (_request, response) => {
            response.type('html').send(renderHtml());
        });
    }
    else {
        const vite = await createViteServer({
            server: { middlewareMode: true },
            appType: 'custom'
        });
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
export async function startServer(port = Number(process.env.PORT) || DEFAULT_PORT) {
    initializeDatabase();
    const app = await createApp();
    app.listen(port, () => {
        console.log(`Linkbox is running at http://localhost:${port}`);
    });
}
if (process.env.NODE_ENV !== 'test') {
    startServer().catch((error) => {
        console.error('Failed to start Linkbox server', error);
        process.exit(1);
    });
}
