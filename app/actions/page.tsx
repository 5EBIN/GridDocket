"use client";
import Link from "next/link";
import { useState } from "react";
import { useApp } from "@/components/Shell";
import { Card, Header, Pill, ROLE_NAMES, call, json, useData } from "@/components/ui";

function NewActionButton({ onDone }: { onDone: () => void }) {
  const { projectId } = useApp();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ title: "", owner: "site", due: "" });
  const [error, setError] = useState("");
  async function submit(e: React.FormEvent) {
    e.preventDefault(); setError("");
    try { await call("/api/actions", json("POST", { ...form, project_id: projectId })); setOpen(false); setForm({ title: "", owner: "site", due: "" }); onDone(); }
    catch (e: any) { setError(e.message); }
  }
  return (
    <div data-ui-id="actions.btn.new" style={{ marginBottom: 12 }}>
      <button className="btn p" onClick={() => setOpen(!open)}>New action</button>
      {open && (
        <form className="stack" onSubmit={submit} style={{ marginTop: 8 }}>
          <input required placeholder="Title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          <select value={form.owner} onChange={(e) => setForm({ ...form, owner: e.target.value })} aria-label="Owner">
            {["pm", "site", "admin"].map((r) => <option key={r} value={r}>{ROLE_NAMES[r]}</option>)}
          </select>
          <input required type="date" aria-label="Due date" value={form.due} onChange={(e) => setForm({ ...form, due: e.target.value })} />
          <button className="btn">Add</button>
          {error && <span className="err">{error}</span>}
        </form>
      )}
    </div>
  );
}
function ActionTable({ rows, role, set }: { rows: any[]; role: string; set: (id: string, status: string) => void }) {
  const { projects } = useApp();
  return (
    <Card id="actions.table" title="Actions" prov="ai">
      {!rows.length ? <div className="muted">No actions yet. Approve a requirements document or minutes in the inbox.</div> : (
        <table><thead><tr><th>Action</th><th>Project</th><th>Owner</th><th>Due</th><th>Status</th><th>Source</th><th /></tr></thead>
          <tbody>{rows.map((a) => (
            <tr key={a.id}>
              <td>{a.title}</td>
              <td>{projects.find((p) => p.id === a.projectId)?.name}</td>
              <td>{ROLE_NAMES[a.owner]}</td>
              <td>{a.due ?? "—"}</td>
              <td><Pill k={a.overdue ? "r" : a.status === "done" ? "g" : "a"}>{a.overdue ? `Overdue · ${a.status}` : a.status}</Pill></td>
              <td>{a.sourceDocumentId ? <Link href={`/documents/${a.sourceDocumentId}/review`}>{a.sourcePage ? `p.${a.sourcePage}` : "open"}</Link> : "manual"}</td>
              <td className="stack">
                {a.status === "open" && (role !== "site" || a.owner === "site") && <button className="btn" onClick={() => set(a.id, "submitted")}>Submit</button>}
                {role !== "site" && a.status === "submitted" && <><button className="btn p" onClick={() => set(a.id, "done")}>Approve</button><button className="btn" onClick={() => set(a.id, "open")}>Send back</button></>}
              </td>
            </tr>
          ))}</tbody></table>
      )}
    </Card>
  );
}
export default function Actions() {
  const { me } = useApp();
  const { data, error, reload } = useData<any[]>("/api/actions");
  const [failed, setFailed] = useState("");
  const set = async (id: string, status: string) => {
    setFailed("");
    try { await call(`/api/actions/${id}`, json("PATCH", { status })); reload(); }
    catch (e: any) { setFailed(e.message); }
  };
  return (
    <>
      <Header title="Actions" sub={me.role === "site" ? "Your tasks." : "Tasks from approved documents, plus manual ones."} />
      <NewActionButton onDone={reload} />
      {(error || failed) && <p className="err">{error || failed}</p>}
      <ActionTable rows={data ?? []} role={me.role} set={set} />
    </>
  );
}
