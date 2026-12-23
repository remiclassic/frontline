import { DatabaseSync } from 'node:sqlite';

/** Durable local LootStore for a trusted host with node:sqlite.
 * Pass one instance to LootAuthority and close it at host shutdown.
 * Keep the database and its sidecar files outside the served game files. */
export class SQLiteLootStore {
  #db;
  #read;
  #create;
  #replace;

  constructor(filename) {
    const db=this.#db=new DatabaseSync(filename);
    try {
      db.exec(`
        PRAGMA busy_timeout=5000;
        PRAGMA journal_mode=WAL;
        PRAGMA synchronous=FULL;
        CREATE TABLE IF NOT EXISTS loot_profiles (
          owner TEXT PRIMARY KEY,
          profile TEXT NOT NULL COLLATE BINARY
        ) STRICT, WITHOUT ROWID;
      `);
      this.#read=db.prepare('SELECT profile FROM loot_profiles WHERE owner=?');
      this.#create=db.prepare('INSERT INTO loot_profiles(owner,profile) VALUES (?,?) ON CONFLICT(owner) DO NOTHING');
      this.#replace=db.prepare('UPDATE loot_profiles SET profile=? WHERE owner=? AND profile=?');
    } catch(error) {
      db.close();
      throw error;
    }
  }

  async read(owner) {
    return this.#read.get(owner)?.profile??null;
  }

  async compareAndSwap(owner,expected,next) {
    // A single statement is an atomic SQLite transaction. Compare the full
    // previous serialization inside that statement, across all connections.
    const result=expected===null?this.#create.run(owner,next):this.#replace.run(next,owner,expected);
    return result.changes===1;
  }

  close() { this.#db.close(); }
}
