import { found, route, WORK } from "@/lib/api";
import { db } from "@/lib/db";
import { files } from "@/lib/storage";
export const GET = route<{ documentId: string }>(WORK, async ({ params }) => {
  const doc = found(await db().document(params.documentId));
  const data = await files().get(found(doc.fileKey));
  return new Response(new Uint8Array(data), { headers: { "content-type": doc.mime, "x-content-type-options": "nosniff", "cache-control": "no-store" } });
});
