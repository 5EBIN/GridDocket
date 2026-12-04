import OpenAI from "openai";

export const MODEL = process.env.OPENROUTER_MODEL ?? "inclusionai/ling-3.0-flash-vl";
const FALLBACK_MODEL = process.env.OPENROUTER_FALLBACK_MODEL ?? "google/gemini-2.5-flash-lite";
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

const REQUIRED = ["full_name", "document_number", "date_of_birth", "expiry_date"];

// One model read. PDFs can name an OpenRouter parsing engine.
async function readFields(model: string, content: any[], engine?: string) {
  const res = await client.chat.completions.create({
    model,
    max_tokens: 1024,
    tools: [{ type: "function", function: KYC_TOOL }],
    tool_choice: { type: "function", function: { name: KYC_TOOL.name } },
    messages: [
      {
        role: "system",
        content:
          "You read identity documents for a KYC check. Copy values exactly as printed. Use null when a field is missing or unreadable; never guess. Dates as YYYY-MM-DD. If the file is not an identity document, use document_type not_an_id.",
      },
      { role: "user", content },
    ],
    // OpenRouter extension, not part of the OpenAI types.
    ...((engine ? { plugins: [{ id: "file-parser", pdf: { engine } }] } : {}) as object),
  });
  const call = res.choices?.[0]?.message.tool_calls?.[0];
  if (!call || call.type !== "function") throw new Error("Model returned no structured result");
  return JSON.parse(call.function.arguments) as Record<string, any>;
}

const doubtful = (f: Record<string, any>) => !(f.confidence >= 0.7) || (f.document_type !== "not_an_id" && !REQUIRED.every((k) => f[k]));

export async function extractKyc(base64: string, mime: string) {
  const url = `data:${mime};base64,${base64}`;
  const fileBlock =
    mime === "application/pdf"
      ? ({ type: "file", file: { filename: "document.pdf", file_data: url } } as const)
      : IMAGE_TYPES.includes(mime as ImageType)
        ? ({ type: "image_url", image_url: { url } } as const)
        : null;
  if (!fileBlock) throw new Error("Unsupported file type. Use JPG, PNG, WEBP, GIF or PDF.");

  const content = [fileBlock, { type: "text", text: "Extract the identity fields." }];

  // First read with MODEL. If it fails or is doubtful, retry once: PDFs with Mistral OCR, images with FALLBACK_MODEL.
  let f: Record<string, any> | null = null;
  try {
    f = await readFields(MODEL, content);
  } catch (e) {
    console.warn("Primary model failed, using fallback"); // no document data in logs
  }
  if (!f || doubtful(f)) {
    try {
      f = mime === "application/pdf" ? await readFields(MODEL, content, "mistral-ocr") : await readFields(FALLBACK_MODEL, content);
    } catch (e) {
      if (!f) throw e; // keep the first result if only the retry failed
    }
  }


  // Checks done in code, not by the model.
  const today = new Date().toISOString().slice(0, 10);
  const checks = {
    expired: f.expiry_date ? f.expiry_date < today : null,
    adult: f.date_of_birth ? new Date(f.date_of_birth) <= new Date(new Date().setFullYear(new Date().getFullYear() - 18)) : null,
    complete: REQUIRED.every((k) => f[k]),
  };
  const decision = f.document_type === "not_an_id" || checks.expired || !checks.complete || !(f.confidence >= 0.7) ? "manual_review" : "pass";
  return { fields: f, checks, decision };
}
