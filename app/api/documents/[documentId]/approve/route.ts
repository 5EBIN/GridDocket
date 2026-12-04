import { found, HttpError, MGR, route } from "@/lib/api";
import { db } from "@/lib/db";
export const POST = route<{ documentId: string }>(MGR, async ({ user, params }) => {
  const doc = found(await db().document(params.documentId));
  if (doc.status === "approved" || doc.status === "rejected") throw new HttpError(409, "Already decided");
  doc.status = "approved";
  await db().saveDocument(doc);
  // Requirements and minutes become tasks for the responsible role only after approval.
  for (const [i, item] of doc.items.entries())
    await db().saveAction({
      id: `${doc.id}-${i}`, projectId: doc.projectId, title: item.title, owner: item.role, due: item.due, status: "open",
      sourceDocumentId: doc.id, sourcePage: item.page, quote: item.quote, note: null, updatedAt: new Date().toISOString(),
    });
  await db().audit(user.email, "approved", doc.id);
  return doc;
});
