import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";

// File storage contract. For Vercel, add a Blob implementation and select it in files().
export interface FileStore {
  put(key: string, data: Buffer): Promise<void>;
  get(key: string): Promise<Buffer>;
  remove(key: string): Promise<void>;
}

const dir = path.join(process.cwd(), "data", "uploads");
const at = (key: string) => path.join(dir, path.basename(key));

const local: FileStore = {
  async put(key, data) {
    await mkdir(dir, { recursive: true });
    await writeFile(at(key), data);
  },
  get: (key) => readFile(at(key)),
  remove: (key) => rm(at(key), { force: true }),
};

export const files = (): FileStore => local;
