import path from 'node:path';

export const DEFAULT_DATA_DIR = 'data';
export const DEFAULT_DATABASE_FILENAME = 'linkbox.sqlite';

export interface ServerConfig {
  dataDir: string;
  databasePath: string;
}

export function getDataDir(env: NodeJS.ProcessEnv = process.env): string {
  return path.resolve(env.LINKBOX_DATA_DIR ?? DEFAULT_DATA_DIR);
}

export function getDatabasePath(env: NodeJS.ProcessEnv = process.env): string {
  const explicitDatabasePath = env.LINKBOX_DATABASE_PATH;

  if (explicitDatabasePath && explicitDatabasePath.trim().length > 0) {
    return path.resolve(explicitDatabasePath);
  }

  return path.join(getDataDir(env), DEFAULT_DATABASE_FILENAME);
}

export function getServerConfig(env: NodeJS.ProcessEnv = process.env): ServerConfig {
  const databasePath = getDatabasePath(env);

  return {
    dataDir: path.dirname(databasePath),
    databasePath
  };
}
