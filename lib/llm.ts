import OpenAI from "openai";

export const MODEL = process.env.OPENROUTER_MODEL ?? "openai/gpt-4o-mini";
// OpenAI SDK pointed at OpenRouter. Server-side only: never import this in a client component.
// The "missing" fallback lets `next build` run without a key; requests then fail with 401.
export const client = new OpenAI({ baseURL: "https://openrouter.ai/api/v1", apiKey: process.env.OPENROUTER_API_KEY ?? "missing" });

export const KYC_TOOL = {
  name: "record_identity_document",
  description: "Record the fields read from an identity document.",
  parameters: {
    type: "object" as const,
    properties: {
      document_type: { type: "string", enum: ["passport", "national_id", "driving_licence", "residence_permit", "other", "not_an_id"] },
      full_name: { type: ["string", "null"] },
      document_number: { type: ["string", "null"] },
      date_of_birth: { type: ["string", "null"], description: "YYYY-MM-DD" },
      expiry_date: { type: ["string", "null"], description: "YYYY-MM-DD" },
      nationality: { type: ["string", "null"] },
      issuing_country: { type: ["string", "null"] },
      confidence: { type: "number", description: "0 to 1, overall legibility and certainty" },
      issues: { type: "array", items: { type: "string" }, description: "Blur, glare, cropped, tampering signs, unreadable fields" },
    },
    required: ["document_type", "full_name", "document_number", "date_of_birth", "expiry_date", "nationality", "issuing_country", "confidence", "issues"],
  },
};

const IMAGE_TYPES = ["image/jpeg", "image/png", "image/gif", "image/webp"] as const;
type ImageType = (typeof IMAGE_TYPES)[number];

export async function extractKyc(base64: string, mime: string) {
  const url = `data:${mime};base64,${base64}`;
  const fileBlock =
    mime === "application/pdf"
      ? ({ type: "file", file: { filename: "document.pdf", file_data: url } } as const)
      : IMAGE_TYPES.includes(mime as ImageType)
        ? ({ type: "image_url", image_url: { url } } as const)
        : null;
  if (!fileBlock) throw new Error("Unsupported file type. Use JPG, PNG, WEBP, GIF or PDF.");

  const res = await client.chat.completions.create({
    model: MODEL,
    max_tokens: 1024,
    tools: [{ type: "function", function: KYC_TOOL }],
    tool_choice: { type: "function", function: { name: KYC_TOOL.name } },
    messages: [
      {
        role: "system",
        content:
          "You read identity documents for a KYC check. Copy values exactly as printed. Use null when a field is missing or unreadable; never guess. Dates as YYYY-MM-DD. If the file is not an identity document, use document_type not_an_id.",
      },
      { role: "user", content: [fileBlock, { type: "text", text: "Extract the identity fields." }] },
    ],
  });
  const call = res.choices[0]?.message.tool_calls?.[0];
  if (!call || call.type !== "function") throw new Error("Model returned no structured result");
  const f = JSON.parse(call.function.arguments) as Record<string, any>;

  // Checks done in code, not by the model.
  const today = new Date().toISOString().slice(0, 10);
  const checks = {
    expired: f.expiry_date ? f.expiry_date < today : null,
    adult: f.date_of_birth ? new Date(f.date_of_birth) <= new Date(new Date().setFullYear(new Date().getFullYear() - 18)) : null,
    complete: ["full_name", "document_number", "date_of_birth", "expiry_date"].every((k) => f[k]),
  };
  const decision = f.document_type === "not_an_id" || checks.expired || !checks.complete || f.confidence < 0.7 ? "manual_review" : "pass";
  return { fields: f, checks, decision };
}
