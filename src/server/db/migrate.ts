import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { openDatabase, type LinkboxDatabase } from './connection.js';
import { LinkboxError } from '../errors.js';

const bundledSchemaSql = `CREATE TABLE IF NOT EXISTS migrations (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL UNIQUE,
  applied_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS bookmarks (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  url TEXT NOT NULL,
  description TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS tags (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  normalized_name TEXT NOT NULL UNIQUE,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS bookmark_tags (
  bookmark_id INTEGER NOT NULL,
  tag_id INTEGER NOT NULL,
  PRIMARY KEY (bookmark_id, tag_id),
  FOREIGN KEY (bookmark_id) REFERENCES bookmarks(id) ON DELETE CASCADE,
  FOREIGN KEY (tag_id) REFERENCES tags(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_bookmarks_title ON bookmarks(title);
CREATE INDEX IF NOT EXISTS idx_bookmarks_url ON bookmarks(url);
CREATE INDEX IF NOT EXISTS idx_tags_normalized_name ON tags(normalized_name);
CREATE INDEX IF NOT EXISTS idx_bookmark_tags_bookmark_id ON bookmark_tags(bookmark_id);
CREATE INDEX IF NOT EXISTS idx_bookmark_tags_tag_id ON bookmark_tags(tag_id);

INSERT OR IGNORE INTO migrations (name, applied_at) VALUES ('001_initial_schema', datetime('now'));
`;

const schemaPathCandidates = [
  path.join(path.dirname(fileURLToPath(import.meta.url)), 'schema.sql'),
  path.join(process.cwd(), 'src/server/db/schema.sql')
];

export function readSchemaSql(): string {
  const schemaPath = schemaPathCandidates.find((candidate) => fs.existsSync(candidate));
  return schemaPath ? fs.readFileSync(schemaPath, 'utf8') : bundledSchemaSql;
}

export function migrateDatabase(database: LinkboxDatabase): void {
  try {
    const schemaSql = readSchemaSql();
    const runMigration = database.transaction(() => {
      database.exec(schemaSql);
    });

    runMigration();
  } catch (error) {
    throw new LinkboxError('DATABASE_MIGRATION_ERROR', 'Failed to initialize SQLite schema', { cause: error });
  }
}

export function initializeDatabase(databasePath?: string): LinkboxDatabase {
  const database = openDatabase(databasePath ? { databasePath } : {});
  migrateDatabase(database);
  return database;
}
