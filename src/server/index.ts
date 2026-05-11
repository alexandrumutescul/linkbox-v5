import { createApp } from './app.js';
import { initializeDatabase } from './db/migrate.js';

const DEFAULT_PORT = 3000;

export { createApp };

export async function startServer(port = Number(process.env.PORT) || DEFAULT_PORT): Promise<void> {
  initializeDatabase();
  const app = await createApp();

  app.listen(port, () => {
    console.log(`Linkbox is running at http://localhost:${port}`);
  });
}

if (process.env.NODE_ENV !== 'test') {
  startServer().catch((error: unknown) => {
    console.error('Failed to start Linkbox server', error);
    process.exit(1);
  });
}
