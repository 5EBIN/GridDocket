"use client";
import { useState } from "react";

const box = { border: "1px solid #ddd", borderRadius: 10, padding: 16, marginBottom: 20 } as const;

export default function Home() {
  const [prompt, setPrompt] = useState("");
  const [answer, setAnswer] = useState("");
  const [kyc, setKyc] = useState<any>(null);
  const [busy, setBusy] = useState<"chat" | "kyc" | null>(null);
  const [err, setErr] = useState("");

  async function call(kind: "chat" | "kyc", url: string, init: RequestInit) {
    setBusy(kind); setErr("");
    try {
      const r = await fetch(url, init);
      const j = await r.json();
      if (!r.ok) throw new Error(j.error);
      kind === "chat" ? setAnswer(j.text) : setKyc(j);
    } catch (e: any) { setErr(e.message); }
    setBusy(null);
  }

  return (
    <main>
      <h1>GridKYC</h1>
      {err && <p style={{ color: "crimson" }}>{err}</p>}

      <section style={box}>
        <h2>Ask the model</h2>
        <textarea value={prompt} onChange={(e) => setPrompt(e.target.value)} rows={3} style={{ width: "100%" }} />
        <button disabled={busy !== null} onClick={() => call("chat", "/api/chat", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ prompt }) })}>
          {busy === "chat" ? "Thinking…" : "Send"}
        </button>
        {answer && <pre style={{ whiteSpace: "pre-wrap" }}>{answer}</pre>}
      </section>

      <section style={box}>
        <h2>KYC check</h2>
        <p>Upload an ID photo or PDF (max 5 MB). Use sample or test documents only.</p>
        <input type="file" accept="image/*,application/pdf" disabled={busy !== null}
          onChange={(e) => { const f = e.target.files?.[0]; if (!f) return; const fd = new FormData(); fd.append("file", f); call("kyc", "/api/kyc", { method: "POST", body: fd }); }} />
        {busy === "kyc" && <p>Reading document…</p>}
        {kyc && (
          <>
            <p><b>Decision:</b> {kyc.decision === "pass" ? "Pass" : "Manual review"}</p>
            <pre style={{ background: "#f6f6f6", padding: 12, overflow: "auto" }}>{JSON.stringify(kyc, null, 2)}</pre>
          </>
        )}
      </section>
    </main>
  );
}
