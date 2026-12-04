"use client";
import Link from "next/link";
import { useApp } from "@/components/Shell";
import { Card, Header, useData } from "@/components/ui";

const m = (v: number) => `AED ${(v / 1e6).toFixed(1)}M`;

function KpiCard({ id, label, value, detail, bad, source }: { id: string; label: string; value: string; detail: string; bad?: boolean; source: string }) {
  return (
    <div className="card kpi" data-ui-id={id}>
      <div className="muted">{label}</div><div className="v">{value}</div>
      <div className={`d ${bad ? "down" : "muted"}`}>{detail}</div><div className="src">{source}</div>
    </div>
  );
}
function SCurveChart({ projectId }: { projectId: string }) {
  const { data } = useData<any[]>(`/api/projects/${projectId}/s-curve`);
  const rows = data ?? [];
  const max = Math.max(1, ...rows.flatMap((p) => [p.planned_value, p.actual_cost ?? 0]));
  const line = (key: string) => rows.map((p, i) => (p[key] === null ? null : `${40 + (i * 550) / Math.max(1, rows.length - 1)},${180 - (p[key] / max) * 165}`)).filter(Boolean).join(" ");
  return (
    <Card id="project.chart.scurve" title="S-curve" prov="computed">
      <svg viewBox="0 0 600 200" width="100%" role="img" aria-label="S-curve of planned value, earned value and actual cost">
        <g stroke="var(--line)"><line x1="40" y1="180" x2="590" y2="180" /><line x1="40" y1="14" x2="40" y2="180" /></g>
        <polyline fill="none" stroke="var(--chart-plan)" strokeWidth="2.5" strokeDasharray="6 4" points={line("planned_value")} />
        <polyline fill="none" stroke="var(--brand)" strokeWidth="2.5" points={line("earned_value")} />
        <polyline fill="none" stroke="var(--bad)" strokeWidth="2" points={line("actual_cost")} />
      </svg>
      <div className="legend"><span><b style={{ background: "var(--chart-plan)" }} />Planned</span><span><b style={{ background: "var(--brand)" }} />Earned</span><span><b style={{ background: "var(--bad)" }} />Actual cost</span></div>
    </Card>
  );
}
function DelayEvidence({ projectId, links }: { projectId: string; links: boolean }) {
  const { data } = useData<any[]>(`/api/projects/${projectId}/delay-evidence`);
  return (
    <Card id="project.delay.evidence" title="What is late (evidence)" prov="computed">
      {!data?.length ? <div className="muted">Nothing late.</div> : (
        <table><thead><tr><th>Item</th><th>Late</th><th>Evidence</th></tr></thead>
          <tbody>{data.map((d, i) => (
            <tr key={i}><td>{d.milestone}</td><td>{d.days_late} d</td>
              <td>{d.cause}{links && d.source_document_id && <> · <Link href={`/documents/${d.source_document_id}/review`}>source{d.page ? ` p.${d.page}` : ""}</Link></>}</td></tr>
          ))}</tbody></table>
      )}
    </Card>
  );
}
export default function Project() {
  const { projectId, projects, me } = useApp();
  const { data: k, error } = useData<any>(`/api/projects/${projectId}/kpis`);
  const { data: a } = useData<any>("/api/actions/summary");
  return (
    <>
      <Header title={projects.find((p) => p.id === projectId)?.name ?? ""} sub="Fictional project · every figure is calculated by code from seeded data." />
      {error && <p className="err">{error}</p>}
      {k && (
        <>
          <div className="grid g4">
            <KpiCard id="home.kpi.cpi" label="Cost performance (CPI)" value={k.cpi.toFixed(2)} detail={`previous ${k.cpi_prev.toFixed(2)}`} bad={k.cpi < 1} source={`${k.source}, ${k.as_of}`} />
            <KpiCard id="home.kpi.spi" label="Schedule performance (SPI)" value={k.spi.toFixed(2)} detail={`previous ${k.spi_prev.toFixed(2)}`} bad={k.spi < 1} source={`${k.source}, ${k.as_of}`} />
            <KpiCard id="project.kpi.eac" label="Estimate at completion" value={m(k.eac_aed)} detail={`budget ${m(k.bac_aed)}`} bad={k.eac_aed > k.bac_aed} source="BAC ÷ CPI" />
            <KpiCard id="project.kpi.cv" label="Cost variance" value={m(k.cost_variance_aed)} detail="EV − AC" bad={k.cost_variance_aed < 0} source={`as of ${k.as_of}`} />
            <KpiCard id="project.kpi.sv" label="Schedule variance" value={`${k.schedule_variance_days} days`} detail="worst milestone slip" bad={k.schedule_variance_days < 0} source="Milestones" />
            <KpiCard id="project.kpi.co" label="Open change orders" value={String(k.open_change_orders)} detail={`${m(k.value_aed)} pending`} source="Seeded sample data" />
            <KpiCard id="home.kpi.overdue" label="Overdue actions (all projects)" value={String(a?.overdue ?? "…")} detail={`${a?.closed_week ?? 0} closed this week`} bad={a?.overdue > 0} source="Actions register" />
          </div>
          <div className="grid g2" style={{ marginTop: 14 }}>
            <SCurveChart projectId={projectId} />
            <DelayEvidence projectId={projectId} links={me.role !== "client"} />
          </div>
        </>
      )}
    </>
  );
}
