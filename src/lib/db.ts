// Tiny JSON-file tables for local/dev use. Server-only. Lives in PUFFIN_DATA_DIR (gitignored).
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

export const DATA_DIR = process.env.PUFFIN_DATA_DIR || path.join(process.cwd(), "data");

export function readTable<T>(name: string, fallback: T): T {
  const file = path.join(DATA_DIR, `${name}.json`);
  if (!existsSync(file)) return fallback;
  return JSON.parse(readFileSync(file, "utf8")) as T;
}

export function writeTable<T>(name: string, data: T) {
  mkdirSync(DATA_DIR, { recursive: true });
  writeFileSync(path.join(DATA_DIR, `${name}.json`), JSON.stringify(data, null, 2));
}
