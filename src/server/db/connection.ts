import Database from 'better-sqlite3';
import fs from 'node:fs';
import path from 'node:path';
import { getDatabasePath } from '../config.js';
import { LinkboxError } from '../errors.js';

export type LinkboxDatabase = Database.Database;

export interface OpenDatabaseOptions {
  databasePath?: string;
}

let activeDatabase: LinkboxDatabase | undefined;

export function openDatabase(options: OpenDatabaseOptions = {}): LinkboxDatabase {
  const databasePath = options.databasePath ?? getDatabasePath();

  try {
    fs.mkdirSync(path.dirname(databasePath), { recursive: true });
    const database = new Database(databasePath);
    database.pragma('foreign_keys = ON');
    database.pragma('journal_mode = WAL');
    database.pragma('synchronous = NORMAL');
    database.pragma('busy_timeout = 5000');
    activeDatabase = database;
    return database;
  } catch (error) {
    throw new LinkboxError('DATABASE_CONNECTION_ERROR', `Failed to open SQLite database at ${databasePath}`, {
      cause: error
    });
  }
}

export function getActiveDatabase(): LinkboxDatabase {
  if (!activeDatabase) {
    activeDatabase = openDatabase();
  }

  return activeDatabase;
}

export function setActiveDatabase(database: LinkboxDatabase | undefined): void {
  activeDatabase = database;
}

export function closeDatabase(database: LinkboxDatabase | undefined = activeDatabase): void {
  if (!database) {
    return;
  }

  if (database.open) {
    database.close();
  }

  if (database === activeDatabase) {
    activeDatabase = undefined;
  }
}
