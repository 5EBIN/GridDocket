import { db } from "@/lib/db";
import { files } from "@/lib/storage";

export const runtime = "nodejs";
type Ctx = { params: Promise<{ id: string }> };

export async function GET(_: Request, { params }: Ctx) {
  const { id } = await params;
  const doc = await db().getDocument(id);
  if (!doc) return Response.json({ error: "Not found" }, { status: 404 });
  return Response.json({ doc, messages: await db().listMessages(id) });
}

export async function DELETE(_: Request, { params }: Ctx) {
  const { id } = await params;
  const doc = await db().getDocument(id);
  if (doc?.fileKey) await files().remove(doc.fileKey);
  await db().deleteDocument(id);
  return Response.json({ ok: true });
}
