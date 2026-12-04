import path from "node:path";
import { sqliteRepo } from "./sqlite";
import type { Repo } from "./types";

export type * from "./types";

let repo: Repo | undefined;
export function db(): Repo {
  if (repo) return repo;
  const driver = process.env.DB_DRIVER ?? "sqlite";
  // Add "postgres" or "turso" here. SQLite files do not persist on Vercel.
  if (driver !== "sqlite") throw new Error(`Unknown DB_DRIVER "${driver}"`);
  return (repo = sqliteRepo(path.join(process.cwd(), "data", "griddesk.db")));
}
