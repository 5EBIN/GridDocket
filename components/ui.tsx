"use client";
import { useCallback, useEffect, useState } from "react";

export async function call(url: string, init?: RequestInit) {
  const r = await fetch(url, init);
  const j = await r.json().catch(() => ({ error: r.statusText }));
  if (r.status === 401) location.href = "/login";
  if (!r.ok) throw new Error(j.error ?? j.message ?? "Failed");
  return j;
}
export const json = (method: string, body: unknown): RequestInit => ({ method, headers: { "content-type": "application/json" }, body: JSON.stringify(body) });

export function useData<T = any>(url: string) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState("");
  const reload = useCallback(() => {
    call(url).then((d) => { setData(d); setError(""); }).catch((e) => setError(e.message));
  }, [url]);
  useEffect(() => { setData(null); reload(); }, [reload]);
  return { data, error, reload };
}

const PV = { computed: ["c", "Computed"], ai: ["a", "AI-assisted"], human: ["h", "Person-approved"] } as const;
export function Card({ id, title, prov, extra, children }: { id: string; title: string; prov?: keyof typeof PV; extra?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="card" data-ui-id={id}>
      <div className="ch"><h2>{title}</h2>{prov && <span className={`pv ${PV[prov][0]}`}>{PV[prov][1]}</span>}{extra}</div>
      {children}
    </section>
  );
}
export const Header = ({ title, sub, children }: { title: string; sub: string; children?: React.ReactNode }) => (
  <header className="top"><div><h1>{title}</h1><div className="muted">{sub}</div></div><div className="stack">{children}</div></header>
);
export const Pill = ({ k, children }: { k: "g" | "a" | "r"; children: React.ReactNode }) => <span className={`pill ${k}`}>{children}</span>;
export const confPill = (c: number) => <Pill k={c >= 0.92 ? "g" : c >= 0.7 ? "a" : "r"}>{c.toFixed(2)}</Pill>;
export const STATUS: Record<string, [string, "g" | "a" | "r"]> = {
  review: ["Needs review", "a"], manual: ["Manual entry", "r"], auto_accepted: ["Auto-accepted", "g"], approved: ["Approved", "g"], rejected: ["Rejected", "r"],
};
export const ROLE_NAMES: Record<string, string> = { admin: "Org admin", pm: "Project manager", site: "Site / documents", client: "Client (read-only)" };
