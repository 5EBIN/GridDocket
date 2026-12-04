"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useApp } from "@/components/Shell";
import { Card, Header, Pill, STATUS, call, confPill, json, useData } from "@/components/ui";

const SAMPLES = [["requirements", "Client requirements"], ["invoice-po-typo", "Invoice with PO typo"], ["minutes", "Site minutes"], ["id", "Specimen ID"]];

function UploadDropzone({ projectId }: { projectId: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function upload(file?: File) {
    if (!file || busy) return;
    setBusy(true); setError("");
    try {
      const target = await call("/api/documents/upload-url", json("POST", { filename: file.name, content_type: file.type, project_id: projectId }));
      const body = new FormData();
      body.append("file", file); body.append("project_id", projectId);
      const doc = await call(target.url, { method: "POST", body });
      router.push(`/documents/${doc.id}/review`);
    } catch (e: any) { setError(e.message); setBusy(false); }
  }
  async function sample(name: string) {
    const blob = await (await fetch(`/samples/${name}.pdf`)).blob();
    upload(new File([blob], `${name}.pdf`, { type: "application/pdf" }));
  }
  return (
    <>
      <label className="drop" data-ui-id="inbox.dropzone" style={{ display: "block", cursor: "pointer" }}
        onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); upload(e.dataTransfer.files[0]); }}>
        <b>{busy ? "Reading document…" : "Drop a PDF or image here, or click to choose"}</b>
        <div>Up to 4 MB. Use sample or test documents only.</div>
        <input type="file" hidden disabled={busy} accept="image/*,application/pdf" onChange={(e) => upload(e.target.files?.[0])} />
      </label>
      <div className="stack" style={{ marginBottom: 14 }}>
        {SAMPLES.map(([file, label]) => <button key={file} className="btn" disabled={busy} onClick={() => sample(file)}>Sample: {label}</button>)}
      </div>
      {error && <p className="err">{error}</p>}
    </>
  );
}
function PipelineTable() {
  const { data, error } = useData<any[]>("/api/documents");
  return (
    <Card id="inbox.pipeline" title="Processing" extra={<span className="muted">uploaded · stored · OCR · extracted · validated · reviewed · posted</span>}>
      {error && <p className="err">{error}</p>}
      {!data?.length ? <div className="muted">No documents yet.</div> : (
        <table><thead><tr><th>Document</th><th>Type</th><th>Stages</th><th>Lowest confidence</th><th>Status</th></tr></thead>
          <tbody>{data.map((d) => (
            <tr key={d.id}>
              <td><Link href={`/documents/${d.id}/review`}>{d.title}</Link></td>
              <td>{d.docType.replaceAll("_", " ")}</td>
              <td><span className="stg">{Array.from({ length: 7 }, (_, i) => <i key={i} className={i < (d.status === "approved" ? 7 : d.status === "rejected" ? 6 : 5) ? "on" : ""} />)}</span></td>
              <td>{confPill(d.confidence_min)}</td>
              <td><Pill k={STATUS[d.status][1]}>{STATUS[d.status][0]}</Pill></td>
            </tr>
          ))}</tbody></table>
      )}
    </Card>
  );
}
function ConfidenceTier({ id, title, value, note }: { id: string; title: string; value?: number; note: string }) {
  return <Card id={id} title={title} prov="computed"><div className="big">{value ?? 0}%</div><div className="muted">{note}</div></Card>;
}
export default function Inbox() {
  const { projectId } = useApp();
  const { data: s } = useData<any>("/api/documents/summary");
  return (
    <>
      <Header title="Document inbox" sub="Each file is read, checked by code, and sent to a person when needed." />
      <UploadDropzone projectId={projectId} />
      <PipelineTable />
      <div className="grid g3" style={{ marginTop: 14 }}>
        <ConfidenceTier id="inbox.tier.auto" title="Auto ≥ 0.92" value={s?.auto_accept_pct} note="Accepted if checks also pass" />
        <ConfidenceTier id="inbox.tier.review" title="Review 0.70 to 0.92" value={s?.review_pct} note="Pre-filled for confirmation" />
        <ConfidenceTier id="inbox.tier.manual" title="Manual below 0.70" value={s?.manual_pct} note="Check against the page" />
      </div>
    </>
  );
}
