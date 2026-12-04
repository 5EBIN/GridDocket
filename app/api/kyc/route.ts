import { extractKyc } from "@/lib/llm";

export const runtime = "nodejs";
const MAX = 5 * 1024 * 1024;

export async function POST(req: Request) {
  const form = await req.formData();
  const file = form.get("file");
  if (!(file instanceof File)) return Response.json({ error: "No file" }, { status: 400 });
  if (file.size > MAX) return Response.json({ error: "File over 5 MB" }, { status: 413 });
  try {
    const base64 = Buffer.from(await file.arrayBuffer()).toString("base64");
    return Response.json(await extractKyc(base64, file.type)); // nothing is stored or logged
  } catch (e: any) {
    return Response.json({ error: e.message ?? "Failed" }, { status: 500 });
  }
}
