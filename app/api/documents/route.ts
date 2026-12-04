import { db, type Doc } from "@/lib/db";
import { analyze, MAX_BYTES, TYPES } from "@/lib/documents";
import { files } from "@/lib/storage";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  return Response.json(await db().listDocuments());
}

export async function POST(req: Request) {
  const file = (await req.formData()).get("file");
  if (!(file instanceof File)) return Response.json({ error: "No file" }, { status: 400 });
  if (!TYPES.includes(file.type)) return Response.json({ error: "Use JPG, PNG, WEBP, GIF or PDF" }, { status: 415 });
  if (file.size > MAX_BYTES) return Response.json({ error: "File over 4 MB" }, { status: 413 });
  try {
    const data = Buffer.from(await file.arrayBuffer());
    const { isId, ...result } = await analyze(data.toString("base64"), file.type);
    const id = crypto.randomUUID();
    // ID documents: neither the file nor its filename is stored.
    const doc: Doc = { id, ...result, name: isId ? "ID document" : file.name, mime: file.type, fileKey: isId ? null : id, createdAt: new Date().toISOString() };
    if (doc.fileKey) await files().put(doc.fileKey, data);
    await db().addDocument(doc);
    return Response.json(doc);
  } catch (e: any) {
    return Response.json({ error: e.message ?? "Failed" }, { status: 500 });
  }
}
