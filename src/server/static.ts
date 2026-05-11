import express, { type RequestHandler } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const serverDir = path.dirname(fileURLToPath(import.meta.url));

export interface StaticClientOptions {
  clientDist?: string;
}

export function getClientDistPath(): string {
  return path.resolve(serverDir, '../../client');
}

export function createProductionStaticMiddleware(options: StaticClientOptions = {}): RequestHandler[] {
  const clientDist = options.clientDist ?? getClientDistPath();
  const indexPath = path.join(clientDist, 'index.html');

  const serveAssets = express.static(path.join(clientDist, 'assets'), {
    immutable: true,
    index: false,
    maxAge: '1y'
  });

  const serveRootFiles = express.static(clientDist, {
    index: false,
    maxAge: '1h',
    setHeaders(response, filePath) {
      if (filePath === indexPath) {
        response.setHeader('Cache-Control', 'no-cache');
      }
    }
  });

  const spaFallback: RequestHandler = (request, response, next) => {
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      next();
      return;
    }

    if (request.path.startsWith('/api/')) {
      next();
      return;
    }

    if (!fs.existsSync(indexPath)) {
      next(new Error(`Built client entry not found at ${indexPath}. Run npm run build before starting production.`));
      return;
    }

    response.status(200).sendFile(indexPath, {
      headers: {
        'Cache-Control': 'no-cache'
      }
    });
  };

  return [mountAssets(serveAssets), serveRootFiles, spaFallback];
}

function mountAssets(serveAssets: RequestHandler): RequestHandler {
  const router = express.Router();
  router.use('/assets', serveAssets);
  return router;
}
