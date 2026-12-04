import { found, HttpError, route, WORK } from "@/lib/api";
import { db } from "@/lib/db";
import { ask } from "@/lib/documents";
import { files } from "@/lib/storage";
export const POST = route(WORK, async ({ req }) => {
  const form = await req.formData();
  const doc = found(await db().document(String(form.get("document_id"))));
  const question = String(form.get("question") ?? "").trim();
  if (!question || question.length > 1000) throw new HttpError(400, "Enter a question under 1000 characters");
  if (!doc.fileKey) throw new HttpError(400, "ID files are not stored, so they cannot be questioned");
  const data = await files().get(doc.fileKey);
  return { role: "assistant", question, ...(await ask(data.toString("base64"), doc.mime, question)) };
});
