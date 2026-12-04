import { found, HttpError, route, WORK } from "@/lib/api";
import { db } from "@/lib/db";
import { checkDocument } from "@/lib/rules";
type P = { documentId: string };
export const GET = route<P>(WORK, async ({ params }) => found(await db().document(params.documentId)));
// Corrections by position: { fields?: string[], roles?: string[] }
export const PATCH = route<P>(WORK, async ({ req, user, params }) => {
  const doc = found(await db().document(params.documentId));
  if (doc.status === "approved" || doc.status === "rejected") throw new HttpError(409, "Already decided");
  if (doc.docType === "identity_document") throw new HttpError(409, "ID values are masked and cannot be edited");
  const body = await req.json();
  doc.fields = doc.fields.map((f, i) => {
    const v = body.fields?.[i];
    return typeof v === "string" && v !== (f.value ?? "") ? { ...f, value: v, confidence: 1 } : f;
  });
  doc.items = doc.items.map((it, i) => (["pm", "site", "admin"].includes(body.roles?.[i]) ? { ...it, role: body.roles[i] } : it));
  doc.checks = checkDocument(doc.docType, doc.fields, await db().purchaseOrders(doc.projectId));
  if (doc.status === "auto_accepted") doc.status = "review";
  await db().saveDocument(doc);
  await db().audit(user.email, "corrected", doc.id);
  return doc;
});
