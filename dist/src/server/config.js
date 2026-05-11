import path from 'node:path';
export const DEFAULT_DATA_DIR = 'data';
export const DEFAULT_DATABASE_FILENAME = 'linkbox.sqlite';
export function getDataDir(env = process.env) {
    return path.resolve(env.LINKBOX_DATA_DIR ?? DEFAULT_DATA_DIR);
}
export function getDatabasePath(env = process.env) {
    const explicitDatabasePath = env.LINKBOX_DATABASE_PATH;
    if (explicitDatabasePath && explicitDatabasePath.trim().length > 0) {
        return path.resolve(explicitDatabasePath);
    }
    return path.join(getDataDir(env), DEFAULT_DATABASE_FILENAME);
}
export function getServerConfig(env = process.env) {
    const databasePath = getDatabasePath(env);
    return {
        dataDir: path.dirname(databasePath),
        databasePath
    };
}
