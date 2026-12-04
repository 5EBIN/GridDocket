import { db } from "@/lib/db";
import { ask, MAX_BYTES, TYPES } from "@/lib/documents";
import { files } from "@/lib/storage";

export const runtime = "nodejs";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const doc = await db().getDocument(id);
  if (!doc) return Response.json({ error: "Not found" }, { status: 404 });
  const form = await req.formData();
  const question = String(form.get("question") ?? "").trim();
  if (!question || question.length > 1000) return Response.json({ error: "Enter a question under 1000 characters" }, { status: 400 });
  try {
    let data: Buffer;
    let mime = doc.mime;
    if (doc.fileKey) data = await files().get(doc.fileKey);
    else {
      // Unstored (ID) documents: the browser sends the file with each question.
      const file = form.get("file");
      if (!(file instanceof File) || !TYPES.includes(file.type) || file.size > MAX_BYTES) return Response.json({ error: "Attach the document again" }, { status: 400 });
      data = Buffer.from(await file.arrayBuffer());
      mime = file.type;
    }
    const message = { question, ...(await ask(data.toString("base64"), mime, question)), createdAt: new Date().toISOString() };
    if (doc.fileKey) await db().addMessage(id, message); // ID questions and answers are not stored
    return Response.json(message);
  } catch (e: any) {
    return Response.json({ error: e.message ?? "Failed" }, { status: 500 });
  }
}
