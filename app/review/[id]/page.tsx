"use client";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import type { Doc, Message } from "@/lib/db/types";
import { heldFiles } from "@/lib/memory";

export default function Review() {
  const { id } = useParams<{ id: string }>();
  const [doc, setDoc] = useState<Doc | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [held, setHeld] = useState<File | undefined>(() => heldFiles.get(id));
  const [heldUrl, setHeldUrl] = useState("");
  const [question, setQuestion] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch(`/api/documents/${id}`).then(async (r) => {
      const j = await r.json();
      if (!r.ok) return setError(j.error);
      setDoc(j.doc); setMessages(j.messages);
    }).catch(() => setError("Could not load the document"));
  }, [id]);

  useEffect(() => {
    if (!held) return;
    const url = URL.createObjectURL(held);
    setHeldUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [held]);

  async function send(q: string) {
    if (!q.trim() || busy) return;
    setBusy(true); setError("");
    try {
      const body = new FormData();
      body.append("question", q);
      if (!doc?.fileKey && held) body.append("file", held);
      const r = await fetch(`/api/documents/${id}/ask`, { method: "POST", body });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error);
      setMessages((m) => [...m, j]); setQuestion("");
    } catch (e: any) { setError(e.message); }
    setBusy(false);
  }

  if (!doc) return <p className={error ? "error" : "muted"}>{error || "Loading…"}</p>;
  const src = doc.fileKey ? `/api/documents/${id}/file` : heldUrl;
  const canAsk = !busy && Boolean(doc.fileKey || held);

  return (
    <>
      <h1>{doc.name} <span className={doc.status === "manual_review" ? "pill warn" : "pill"}>{doc.status.replace("_", " ")}</span></h1>
      <p className="muted">{doc.summary}</p>
      <div className="two">
        <div className="card">
          <h2>Source document</h2>
          {!src ? (
            <>
              <p className="muted">ID files are not stored. Choose the same file again to preview it and ask questions.</p>
              <input type="file" accept="image/*,application/pdf" onChange={(e) => { const f = e.target.files?.[0]; if (f) { heldFiles.set(id, f); setHeld(f); } }} />
            </>
          ) : doc.mime === "application/pdf" ? <iframe className="preview" src={src} title="Document preview" /> : <img className="preview" src={src} alt="Document preview" />}
        </div>
        <div>
          <div className="card">
            <h2>Extracted fields <span className="muted">(AI-assisted)</span></h2>
            <table>
              <tbody>
                {doc.fields.map((f, i) => (
                  <tr key={i}>
                    <th>{f.label}</th>
                    <td>{f.value ?? <span className="muted">not found</span>}</td>
                    <td><span className={f.confidence >= 0.85 ? "pill" : "pill warn"}>{Number(f.confidence).toFixed(2)}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="card">
            <h2>Ask this document</h2>
            {doc.questions.map((q) => <button key={q} className="btn" disabled={!canAsk} onClick={() => send(q)}>{q}</button>)}
            {messages.map((m, i) => (
              <div key={i}>
                <div className="q">{m.question}</div>
                <div className="a">
                  {m.answer}
                  {m.quote && <div className="cite">{m.page ? `Page ${m.page}: ` : ""}“{m.quote}”</div>}
                </div>
              </div>
            ))}
            {error && <p className="error">{error}</p>}
            <form className="row" onSubmit={(e) => { e.preventDefault(); send(question); }}>
              <input type="text" value={question} onChange={(e) => setQuestion(e.target.value)} placeholder="Ask a question" maxLength={1000} />
              <button className="btn primary" disabled={!canAsk}>{busy ? "Thinking…" : "Ask"}</button>
            </form>
            <div className="cite">Answers and page numbers come from the model. Check them against the document.</div>
          </div>
        </div>
      </div>
    </>
  );
}
