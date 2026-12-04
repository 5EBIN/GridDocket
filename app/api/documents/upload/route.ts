import { HttpError, route, WORK } from "@/lib/api";
import { db, type Doc } from "@/lib/db";
import { extract, MAX_BYTES, TYPES } from "@/lib/documents";
import { checkDocument, minConfidence, tier } from "@/lib/rules";
import { files } from "@/lib/storage";

export const POST = route(WORK, async ({ req, user }) => {
  const form = await req.formData();
  const file = form.get("file");
  const projectId = String(form.get("project_id") ?? "");
  if (!(file instanceof File)) throw new HttpError(400, "No file");
  if (!TYPES.includes(file.type)) throw new HttpError(415, "Use JPG, PNG, WEBP, GIF or PDF");
  if (file.size > MAX_BYTES) throw new HttpError(413, "File over 4 MB");
  if (!(await db().projects()).some((p) => p.id === projectId)) throw new HttpError(400, "Choose a project");

  const data = Buffer.from(await file.arrayBuffer());
  const x = await extract(data.toString("base64"), file.type);
  const checks = x.isId ? x.checks : checkDocument(x.docType, x.fields, await db().purchaseOrders(projectId));
  const level = tier(minConfidence(x));
  const clean = checks.every((c) => c.severity === "ok");
  // Requirements, minutes and IDs always need a person; only clean, confident documents are auto-accepted.
  const status: Doc["status"] = level === "manual" ? "manual" : level === "auto" && clean && !x.isId && !x.items.length ? "auto_accepted" : "review";
  const id = crypto.randomUUID();
  const doc: Doc = {
    id, projectId, title: x.isId ? "ID document" : file.name, docType: x.docType, mime: file.type, summary: x.summary, status,
    fields: x.fields, items: x.items, checks, fileKey: x.isId ? null : id, receivedAt: new Date().toISOString(), note: null,
  };
  if (doc.fileKey) await files().put(doc.fileKey, data);
  await db().saveDocument(doc);
  await db().audit(user.email, "uploaded", id);
  return doc;
});
