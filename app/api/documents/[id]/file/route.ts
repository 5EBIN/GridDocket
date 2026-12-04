import { db } from "@/lib/db";
import { files } from "@/lib/storage";

export const runtime = "nodejs";

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const doc = await db().getDocument((await params).id);
  if (!doc?.fileKey) return Response.json({ error: "File not stored" }, { status: 404 });
  const data = await files().get(doc.fileKey);
  return new Response(new Uint8Array(data), { headers: { "content-type": doc.mime, "x-content-type-options": "nosniff", "cache-control": "no-store" } });
}
