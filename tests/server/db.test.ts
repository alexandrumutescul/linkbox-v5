import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { closeDatabase, openDatabase, type LinkboxDatabase } from '../../src/server/db/connection.js';
import { initializeDatabase, migrateDatabase } from '../../src/server/db/migrate.js';

let tempDir: string;
let database: LinkboxDatabase | undefined;

beforeEach(() => {
  tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'linkbox-db-'));
});

afterEach(() => {
  closeDatabase(database);
  database = undefined;
  fs.rmSync(tempDir, { recursive: true, force: true });
});

describe('SQLite database initialization', () => {
  it('creates the database file and bookmark/tag schema in a new data directory', () => {
    const databasePath = path.join(tempDir, 'nested', 'linkbox.sqlite');

    database = initializeDatabase(databasePath);

    expect(fs.existsSync(databasePath)).toBe(true);
    const tables = database
      .prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name IN ('bookmarks', 'tags', 'bookmark_tags', 'migrations')")
      .all() as Array<{ name: string }>;

    expect(tables.map((table) => table.name).sort()).toEqual(['bookmark_tags', 'bookmarks', 'migrations', 'tags']);
    expect(database.pragma('foreign_keys', { simple: true })).toBe(1);
  });

  it('runs schema migration idempotently without duplicating migration metadata', () => {
    const databasePath = path.join(tempDir, 'linkbox.sqlite');
    database = openDatabase({ databasePath });

    migrateDatabase(database);
    migrateDatabase(database);

    const migrationCount = database
      .prepare("SELECT count(*) AS count FROM migrations WHERE name = '001_initial_schema'")
      .get() as { count: number };

    expect(migrationCount.count).toBe(1);
  });

  it('allows explicit connection cleanup', () => {
    database = initializeDatabase(path.join(tempDir, 'linkbox.sqlite'));
    expect(database.open).toBe(true);

    closeDatabase(database);

    expect(database.open).toBe(false);
    database = undefined;
  });
});
