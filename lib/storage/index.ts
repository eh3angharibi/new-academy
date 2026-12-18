import "server-only";
import { randomUUID } from "node:crypto";
import { mkdir, readFile, rm, stat, writeFile } from "node:fs/promises";
import path from "node:path";

/** File storage abstraction; local disk today, S3-compatible later. Keys are UUIDs. */
export interface FileStorage {
  put(data: Buffer, key?: string): Promise<string>;
  get(key: string): Promise<Buffer | null>;
  exists(key: string): Promise<boolean>;
  remove(key: string): Promise<void>;
}

const KEY_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isStorageKey(key: string): boolean {
  return KEY_RE.test(key);
}

export class LocalFileStorage implements FileStorage {
  constructor(private readonly root: string) {}

  private pathFor(key: string) {
    if (!isStorageKey(key)) throw new Error("Invalid storage key");
    return path.join(this.root, key);
  }

  async put(data: Buffer, key = randomUUID()) {
    await mkdir(this.root, { recursive: true });
    await writeFile(this.pathFor(key), data);
    return key;
  }

  async get(key: string) {
    try {
      return await readFile(this.pathFor(key));
    } catch {
      return null;
    }
  }

  async exists(key: string) {
    try {
      return (await stat(this.pathFor(key))).isFile();
    } catch {
      return false;
    }
  }

  async remove(key: string) {
    await rm(this.pathFor(key), { force: true });
  }
}

let storage: FileStorage | null = null;

export function getStorage(): FileStorage {
  if (!storage) {
    const dir = process.env.UPLOAD_DIR || "./storage/uploads";
    // Runtime uploads live outside the release. Never trace the working tree into standalone.
    storage = new LocalFileStorage(path.resolve(/* turbopackIgnore: true */ process.cwd(), dir));
  }
  return storage;
}
