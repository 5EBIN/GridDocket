#!/usr/bin/env node
// Usage: OPENROUTER_API_KEY=... node scripts/kyc.mjs path/to/id.jpg
import fs from "node:fs";
import path from "node:path";
import OpenAI from "openai";

const file = process.argv[2];
if (!file) { console.error("Usage: node scripts/kyc.mjs <image-or-pdf>"); process.exit(1); }
const mimes = { ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png", ".webp": "image/webp", ".gif": "image/gif", ".pdf": "application/pdf" };
const mime = mimes[path.extname(file).toLowerCase()];
if (!mime) { console.error("Use JPG, PNG, WEBP, GIF or PDF"); process.exit(1); }

const data = fs.readFileSync(file).toString("base64");
const url = `data:${mime};base64,${data}`;
const block = mime === "application/pdf"
  ? { type: "file", file: { filename: "document.pdf", file_data: url } }
  : { type: "image_url", image_url: { url } };

if (!process.env.OPENROUTER_API_KEY) { console.error("Set OPENROUTER_API_KEY"); process.exit(1); }
const client = new OpenAI({ baseURL: "https://openrouter.ai/api/v1", apiKey: process.env.OPENROUTER_API_KEY });
const res = await client.chat.completions.create({
  model: process.env.OPENROUTER_MODEL ?? "openai/gpt-4o-mini",
  max_tokens: 1024,
  messages: [
    { role: "system", content: "You read identity documents for a KYC check. Copy values exactly as printed. Use null when unreadable. Reply with JSON only: {document_type, full_name, document_number, date_of_birth, expiry_date, nationality, issuing_country, confidence, issues[]}. Dates YYYY-MM-DD." },
    { role: "user", content: [block, { type: "text", text: "Extract the identity fields." }] },
  ],
});
const text = res.choices[0]?.message.content ?? "";
const f = JSON.parse(text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1));
const today = new Date().toISOString().slice(0, 10);
const expired = f.expiry_date ? f.expiry_date < today : null;
console.log(JSON.stringify({ fields: f, expired, decision: expired || !f.full_name || !f.document_number || f.confidence < 0.7 ? "manual_review" : "pass" }, null, 2));
