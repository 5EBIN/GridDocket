import { found, HttpError, MGR, route } from "@/lib/api";
import { db } from "@/lib/db";
export const POST = route<{ documentId: string }>(MGR, async ({ req, user, params }) => {
  const doc = found(await db().document(params.documentId));
  if (doc.status === "approved" || doc.status === "rejected") throw new HttpError(409, "Already decided");
  doc.status = "rejected";
  doc.note = String((await req.json()).reason ?? "").slice(0, 500);
  await db().saveDocument(doc);
  await db().audit(user.email, "rejected", doc.id);
  return doc;
});
