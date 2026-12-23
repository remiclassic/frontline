import type { LootStore } from './LootAuthority';

/** Synchronous local SQLite I/O exposed through the asynchronous host API. */
export class SQLiteLootStore implements LootStore {
  constructor(filename:string);
  read(owner:string):Promise<string|null>;
  compareAndSwap(owner:string,expected:string|null,next:string):Promise<boolean>;
  close():void;
}
