"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { Doc } from "@/lib/db/types";
import { heldFiles } from "@/lib/memory";

const SAMPLES = ["invoice", "minutes", "id"];

export default function Documents() {
  const router = useRouter();
  const [docs, setDocs] = useState<Doc[]>([]);
  const [busy, setBusy] = useState(false);
  const [over, setOver] = useState(false);
  const [error, setError] = useState("");

  const load = () => fetch("/api/documents").then((r) => r.json()).then(setDocs).catch(() => setError("Could not load documents"));
  useEffect(() => { load(); }, []);

  async function upload(file?: File) {
    if (!file || busy) return;
    setBusy(true); setError("");
    try {
      const body = new FormData();
      body.append("file", file);
      const r = await fetch("/api/documents", { method: "POST", body });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error);
      if (!j.fileKey) heldFiles.set(j.id, file);
      router.push(`/review/${j.id}`);
    } catch (e: any) { setError(e.message); setBusy(false); }
  }

  async function sample(name: string) {
    const blob = await (await fetch(`/samples/${name}.pdf`)).blob();
    upload(new File([blob], `sample-${name}.pdf`, { type: "application/pdf" }));
  }

  async function remove(id: string) {
    await fetch(`/api/documents/${id}`, { method: "DELETE" });
    heldFiles.delete(id);
    load();
  }

  return (
    <>
      <h1>Documents</h1>
      <div className="muted">Upload a PDF or image, check the extracted fields, then ask questions about it.</div>
      <label className={over ? "drop over" : "drop"}
        onDragOver={(e) => { e.preventDefault(); setOver(true); }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => { e.preventDefault(); setOver(false); upload(e.dataTransfer.files[0]); }}>
        <b>{busy ? "Reading document…" : "Drop a file here or click to choose"}</b>
        <div className="muted">PDF or image, up to 4 MB. Use sample or test documents only.</div>
        <input type="file" hidden disabled={busy} accept="image/*,application/pdf" onChange={(e) => upload(e.target.files?.[0])} />
      </label>
      <div>
        {SAMPLES.map((s) => <button key={s} className="btn" disabled={busy} onClick={() => sample(s)}>Try sample {s === "id" ? "ID" : s}</button>)}
      </div>
      {error && <p className="error">{error}</p>}
      <div className="card">
        <h2>Recent</h2>
        {docs.length === 0 ? <div className="muted">No documents yet.</div> : (
          <table>
            <thead><tr><th>Name</th><th>Type</th><th>Status</th><th>Added</th><th /></tr></thead>
            <tbody>
              {docs.map((d) => (
                <tr key={d.id}>
                  <td><Link href={`/review/${d.id}`}>{d.name}</Link></td>
                  <td>{d.docType.replaceAll("_", " ")}</td>
                  <td><span className={d.status === "manual_review" ? "pill warn" : "pill"}>{d.status.replace("_", " ")}</span></td>
                  <td>{new Date(d.createdAt).toLocaleString()}</td>
                  <td><button className="btn" onClick={() => remove(d.id)}>Delete</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}
