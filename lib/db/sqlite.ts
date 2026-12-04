import { mkdirSync } from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import * as seed from "./seed";
import type { Repo } from "./types";

export function sqliteRepo(file: string): Repo {
  mkdirSync(path.dirname(file), { recursive: true });
  const db = new DatabaseSync(file);
  // Records are stored as JSON per table: small demo data, easy to remap to Postgres columns later.
  for (const t of ["projects", "periods", "milestones", "pos", "documents", "actions"])
    db.exec(`CREATE TABLE IF NOT EXISTS ${t} (id TEXT PRIMARY KEY, data TEXT NOT NULL)`);
  db.exec("CREATE TABLE IF NOT EXISTS audit (ts TEXT, actor TEXT, event TEXT, object TEXT)");
  const put = (t: string, id: string, v: unknown) =>
    db.prepare(`INSERT INTO ${t} VALUES (?, ?) ON CONFLICT(id) DO UPDATE SET data = excluded.data`).run(id, JSON.stringify(v));
  const all = <T>(t: string): T[] => db.prepare(`SELECT data FROM ${t}`).all().map((r: any) => JSON.parse(r.data));
  const one = <T>(t: string, id: string): T | null => {
    const r: any = db.prepare(`SELECT data FROM ${t} WHERE id = ?`).get(id);
    return r ? JSON.parse(r.data) : null;
  };
  if (!all("projects").length) {
    seed.projects.forEach((p) => put("projects", p.id, p));
    seed.periods.forEach((p) => put("periods", p.projectId + p.period, p));
    seed.milestones.forEach((m) => put("milestones", m.projectId + m.name, m));
    seed.purchaseOrders.forEach((p) => put("pos", p.id, p));
  }
  const of = <T extends { projectId: string }>(t: string, id: string) => all<T>(t).filter((x) => x.projectId === id);
  return {
    projects: async () => all("projects"),
    periods: async (id) => of<any>("periods", id).sort((a, b) => a.period.localeCompare(b.period)),
    milestones: async (id) => of<any>("milestones", id),
    purchaseOrders: async (id) => of<any>("pos", id),
    documents: async () => all<any>("documents").sort((a, b) => b.receivedAt.localeCompare(a.receivedAt)),
    document: async (id) => one("documents", id),
    saveDocument: async (d) => void put("documents", d.id, d),
    actions: async () => all<any>("actions").sort((a, b) => String(a.due ?? "9").localeCompare(String(b.due ?? "9"))),
    action: async (id) => one("actions", id),
    saveAction: async (a) => void put("actions", a.id, a),
    audit: async (actor, event, object) => void db.prepare("INSERT INTO audit VALUES (?,?,?,?)").run(new Date().toISOString(), actor, event, object),
  };
}
