// The only database contract the app knows. To move to Postgres or Turso,
// implement Repo in a new file and select it in ./index.ts. Every method is async for that reason.
export type Field = { label: string; value: string | null; confidence: number };
export type Doc = {
  id: string;
  name: string;
  mime: string;
  docType: string;
  summary: string;
  status: "ready" | "pass" | "manual_review";
  fields: Field[];
  questions: string[];
  fileKey: string | null; // null: the file was deliberately not stored (ID documents)
  createdAt: string;
};
export type Message = { question: string; answer: string; page: number | null; quote: string | null; createdAt: string };

export interface Repo {
  listDocuments(): Promise<Doc[]>;
  getDocument(id: string): Promise<Doc | null>;
  addDocument(doc: Doc): Promise<void>;
  deleteDocument(id: string): Promise<void>;
  listMessages(documentId: string): Promise<Message[]>;
  addMessage(documentId: string, message: Message): Promise<void>;
}
