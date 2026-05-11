import { Router } from 'express';
import { appMetadata } from '../../shared/types.js';
import type { HealthResponse } from '../../shared/api.js';

export function createHealthRouter(): Router {
  const router = Router();

  router.get('/', (_request, response) => {
    const payload: HealthResponse = {
      status: 'healthy',
      service: appMetadata.name,
      timestamp: new Date().toISOString()
    };

    response.status(200).json(payload);
  });

  return router;
}
