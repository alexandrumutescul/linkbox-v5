import { Router } from 'express';
import { appMetadata } from '../../shared/types.js';
export function createHealthRouter() {
    const router = Router();
    router.get('/', (_request, response) => {
        const payload = {
            status: 'healthy',
            service: appMetadata.name,
            timestamp: new Date().toISOString()
        };
        response.status(200).json(payload);
    });
    return router;
}
