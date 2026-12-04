"use client";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { useApp } from "@/components/Shell";
import { Card, Header, Pill, ROLE_NAMES, STATUS, call, confPill, json, useData } from "@/components/ui";
import type { Check, Doc } from "@/lib/db/types";

function PdfViewer({ doc }: { doc: Doc }) {
  const src = `/api/documents/${doc.id}/file`;
  return (
    <Card id="review.viewer" title="Source document">
      {!doc.fileKey ? <p className="muted">ID files are not stored. Only masked values are kept.</p>
        : doc.mime === "application/pdf" ? <iframe className="preview" src={src} title="Document preview" /> : <img className="preview" src={src} alt="Document preview" />}
    </Card>
  );
}
function ExtractedFieldsForm({ doc, onSaved }: { doc: Doc; onSaved: () => void }) {
  const [values, setValues] = useState<string[]>([]);
  const [roles, setRoles] = useState<string[]>([]);
  const [error, setError] = useState("");
  useEffect(() => { setValues(doc.fields.map((f) => f.value ?? "")); setRoles(doc.items.map((i) => i.role)); }, [doc]);
  const locked = doc.status === "approved" || doc.status === "rejected" || doc.docType === "identity_document";
  const dirty = doc.fields.some((f, i) => values[i] !== undefined && values[i] !== (f.value ?? "")) || doc.items.some((it, i) => roles[i] && roles[i] !== it.role);
  async function save() {
    setError("");
    try { await call(`/api/documents/${doc.id}/extraction`, json("PATCH", { fields: values, roles })); onSaved(); }
    catch (e: any) { setError(e.message); }
  }
  return (
    <Card id="review.fields" title="Extracted fields" prov="ai">
      {doc.fields.map((f, i) => (
        <div className="field" key={i} title={f.source_text ?? ""}>
          <span className="muted">{f.name}</span>
          <input value={values[i] ?? ""} disabled={locked} aria-label={f.name} onChange={(e) => setValues(values.map((v, j) => (j === i ? e.target.value : v)))} />
          {confPill(f.confidence)}
        </div>
      ))}
      {doc.items.length > 0 && (
        <table style={{ marginTop: 12 }}><thead><tr><th>Requirement or action</th><th>Due</th><th>Send to</th><th /></tr></thead>
          <tbody>{doc.items.map((it, i) => (
            <tr key={i}>
              <td>{it.title}{it.quote && <div className="cite">{it.page ? `p.${it.page}: ` : ""}“{it.quote}”</div>}</td>
              <td>{it.due ?? "—"}</td>
              <td><select value={roles[i] ?? it.role} disabled={locked} aria-label="Responsible role" onChange={(e) => setRoles(roles.map((r, j) => (j === i ? e.target.value : r)))}>
                {["pm", "site", "admin"].map((r) => <option key={r} value={r}>{ROLE_NAMES[r]}</option>)}
              </select></td>
              <td>{confPill(it.confidence)}</td>
            </tr>
          ))}</tbody></table>
      )}
      {dirty && <button className="btn p" style={{ marginTop: 10 }} onClick={save}>Save corrections</button>}
      {error && <p className="err">{error}</p>}
    </Card>
  );
}
function ValidationIssues({ checks }: { checks: Check[] }) {
  return (
    <Card id="review.validation" title="Checks" prov="computed">
      {!checks.length ? <div className="muted">No code checks for this document type.</div>
        : checks.map((c) => <div key={c.rule} style={{ marginBottom: 6 }}><Pill k={c.severity === "ok" ? "g" : c.severity === "warn" ? "a" : "r"}>{c.severity}</Pill> {c.message}</div>)}
    </Card>
  );
}
function ApproveButton({ run }: { run: () => void }) {
  return <button className="btn p" data-ui-id="review.btn.approve" onClick={run}>Approve and post</button>;
}
function RejectButton({ run }: { run: (reason: string) => void }) {
  const [reason, setReason] = useState("");
  return (
    <>
      <input value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Reason to reject" />
      <button className="btn" data-ui-id="review.btn.reject" disabled={!reason.trim()} onClick={() => run(reason)}>Reject</button>
    </>
  );
}
type Msg = { question: string; content: string; page: number | null; quote: string | null };
function ChatThread({ messages }: { messages: Msg[] }) {
  return (
    <div data-ui-id="ask.thread" style={{ display: "flex", flexDirection: "column", gap: 8 }}>
      {messages.map((m, i) => (
        <div key={i} style={{ display: "contents" }}><div className="msg me">{m.question}</div><div className="msg bot">{m.content}</div></div>
      ))}
    </div>
  );
}
function EvidencePanel({ messages }: { messages: Msg[] }) {
  const last = messages.at(-1);
  return <div className="cite" data-ui-id="ask.evidence">{last?.quote ? `${last.page ? `Page ${last.page}: ` : ""}“${last.quote}”` : "Quotes appear here. Check them against the document."}</div>;
}
function ChatInput({ documentId, onAnswer }: { documentId: string; onAnswer: (m: Msg) => void }) {
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function send(e: React.FormEvent) {
    e.preventDefault();
    if (!q.trim()) return;
    setBusy(true); setError("");
    try {
      const body = new FormData();
      body.append("document_id", documentId); body.append("question", q);
      onAnswer(await call("/api/assistant/ask", { method: "POST", body })); setQ("");
    } catch (e: any) { setError(e.message); }
    setBusy(false);
  }
  return (
    <form data-ui-id="ask.input" onSubmit={send} style={{ display: "flex", gap: 8, marginTop: 10 }}>
      <input style={{ flex: 1, minWidth: 0 }} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Ask about this document" maxLength={1000} />
      <button className="btn p" disabled={busy}>{busy ? "…" : "Ask"}</button>
      {error && <span className="err">{error}</span>}
    </form>
  );
}
export default function Review() {
  const { documentId } = useParams<{ documentId: string }>();
  const { me } = useApp();
  const { data: loaded, error, reload } = useData<Doc>(`/api/documents/${documentId}/extraction`);
  const [messages, setMessages] = useState<Msg[]>([]);
  const [failed, setFailed] = useState("");
  const doc = loaded;
  if (!doc) return <p className={error ? "err" : "muted"}>{error || "Loading…"}</p>;
  const open = doc.status !== "approved" && doc.status !== "rejected";
  const decide = async (what: "approve" | "reject", reason?: string) => {
    setFailed("");
    try { await call(`/api/documents/${documentId}/${what}`, json("POST", { reason })); reload(); }
    catch (e: any) { setFailed(e.message); }
  };
  return (
    <>
      <Header title={doc.title} sub={`${doc.docType.replaceAll("_", " ")} · ${STATUS[doc.status][0]}${doc.note ? `: ${doc.note}` : ""}`}>
        {open && (me.role === "pm" || me.role === "admin")
          ? <><RejectButton run={(r) => decide("reject", r)} /><ApproveButton run={() => decide("approve")} /></>
          : open && <span className="muted">Waiting for a project manager</span>}
      </Header>
      {failed && <p className="err">{failed}</p>}
      <p className="muted">{doc.summary}</p>
      <div className="grid g11">
        <PdfViewer doc={doc} />
        <div className="grid">
          <ExtractedFieldsForm doc={doc} onSaved={reload} />
          <ValidationIssues checks={doc.checks} />
          {doc.fileKey && (
            <div className="card">
              <div className="ch"><h2>Ask this document</h2><span className="pv a">AI-assisted</span></div>
              <ChatThread messages={messages} />
              <EvidencePanel messages={messages} />
              <ChatInput documentId={documentId} onAnswer={(m) => setMessages((x) => [...x, m])} />
            </div>
          )}
        </div>
      </div>
    </>
  );
}
