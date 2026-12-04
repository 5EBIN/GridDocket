import { client, MODEL } from "@/lib/llm";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const { prompt } = await req.json();
  if (typeof prompt !== "string" || !prompt.trim()) return Response.json({ error: "Empty prompt" }, { status: 400 });
  try {
    const res = await client.chat.completions.create({ model: MODEL, max_tokens: 1024, messages: [{ role: "user", content: prompt }] });
    const text = res.choices[0]?.message.content ?? "";
    return Response.json({ text });
  } catch (e: any) {
    return Response.json({ error: e.message ?? "Failed" }, { status: 500 });
  }
}
