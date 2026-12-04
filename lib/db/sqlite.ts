import { mkdirSync } from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import type { Doc, Message, Repo } from "./types";

export function sqliteRepo(file: string): Repo {
  mkdirSync(path.dirname(file), { recursive: true });
  const db = new DatabaseSync(file);
  db.exec(`
    PRAGMA foreign_keys = ON;
    CREATE TABLE IF NOT EXISTS documents (
      id TEXT PRIMARY KEY, name TEXT NOT NULL, mime TEXT NOT NULL, doc_type TEXT NOT NULL, summary TEXT NOT NULL,
      status TEXT NOT NULL, fields TEXT NOT NULL, questions TEXT NOT NULL, file_key TEXT, created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS messages (
      id INTEGER PRIMARY KEY, document_id TEXT NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
      question TEXT NOT NULL, answer TEXT NOT NULL, page INTEGER, quote TEXT, created_at TEXT NOT NULL
    );
  `);
  const toDoc = (r: any): Doc => ({
    id: r.id, name: r.name, mime: r.mime, docType: r.doc_type, summary: r.summary, status: r.status,
    fields: JSON.parse(r.fields), questions: JSON.parse(r.questions), fileKey: r.file_key, createdAt: r.created_at,
  });
  return {
    async listDocuments() {
      return db.prepare("SELECT * FROM documents ORDER BY created_at DESC").all().map(toDoc);
    },
    async getDocument(id) {
      const row = db.prepare("SELECT * FROM documents WHERE id = ?").get(id);
      return row ? toDoc(row) : null;
    },
    async addDocument(d) {
      db.prepare("INSERT INTO documents VALUES (?,?,?,?,?,?,?,?,?,?)").run(
        d.id, d.name, d.mime, d.docType, d.summary, d.status, JSON.stringify(d.fields), JSON.stringify(d.questions), d.fileKey, d.createdAt,
      );
    },
    async deleteDocument(id) {
      db.prepare("DELETE FROM documents WHERE id = ?").run(id);
    },
    async listMessages(documentId) {
      return db
        .prepare("SELECT question, answer, page, quote, created_at AS createdAt FROM messages WHERE document_id = ? ORDER BY id")
        .all(documentId)
        .map((r) => ({ ...r }) as unknown as Message);
    },
    async addMessage(documentId, m) {
      db.prepare("INSERT INTO messages (document_id, question, answer, page, quote, created_at) VALUES (?,?,?,?,?,?)").run(
        documentId, m.question, m.answer, m.page, m.quote, m.createdAt,
      );
    },
  };
}
