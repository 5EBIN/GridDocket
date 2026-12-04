// Database contract. Postgres or Turso: implement Repo in a new file and select it in ./index.ts.
export type Role = "admin" | "pm" | "site" | "client";
export type Field = { name: string; value: string | null; confidence: number; source_text?: string | null; page?: number | null };
export type Item = { title: string; due: string | null; role: Role; page: number | null; quote: string | null; confidence: number };
export type Check = { rule: string; severity: "ok" | "warn" | "fail"; message: string };
export type Doc = {
  id: string; projectId: string; title: string; docType: string; mime: string; summary: string;
  status: "review" | "manual" | "auto_accepted" | "approved" | "rejected";
  fields: Field[]; items: Item[]; checks: Check[]; fileKey: string | null; receivedAt: string; note: string | null;
};
export type Action = {
  id: string; projectId: string; title: string; owner: Role; due: string | null; status: "open" | "submitted" | "done";
  sourceDocumentId: string | null; sourcePage: number | null; quote: string | null; note: string | null; updatedAt: string;
};
export type Project = { id: string; name: string; voltageKv: number; bacAed: number; openChangeOrders: number; changeValueAed: number; asOf: string };
export type Period = { projectId: string; period: string; pv: number; ev: number | null; ac: number | null };
export type Milestone = { projectId: string; name: string; planned: string; forecast: string };
export type PurchaseOrder = { id: string; projectId: string; vendor: string; openAed: number };

export interface Repo {
  projects(): Promise<Project[]>;
  periods(projectId: string): Promise<Period[]>;
  milestones(projectId: string): Promise<Milestone[]>;
  purchaseOrders(projectId: string): Promise<PurchaseOrder[]>;
  documents(): Promise<Doc[]>;
  document(id: string): Promise<Doc | null>;
  saveDocument(doc: Doc): Promise<void>;
  actions(): Promise<Action[]>;
  action(id: string): Promise<Action | null>;
  saveAction(action: Action): Promise<void>;
  audit(actor: string, event: string, object: string): Promise<void>;
}
