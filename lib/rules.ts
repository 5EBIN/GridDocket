// Every number and check here is plain code. No model output decides them.
import type { Action, Check, Doc, Field, Period, Project, PurchaseOrder } from "./db/types";

export const today = () => new Date().toISOString().slice(0, 10);
export const tier = (c: number) => (c >= 0.92 ? "auto" : c >= 0.7 ? "review" : "manual");
export const minConfidence = (d: Pick<Doc, "fields" | "items">) => {
  const all = [...d.fields, ...d.items].map((x) => Number(x.confidence) || 0);
  return all.length ? Math.min(...all) : 0;
};
export const isOverdue = (a: Action) => a.status !== "done" && !!a.due && a.due < today();

export function kpis(p: Project, periods: Period[]) {
  const done = periods.filter((x) => x.ev !== null && x.ac !== null);
  const at = (x?: Period) => (x ? { cpi: x.ev! / x.ac!, spi: x.ev! / x.pv } : { cpi: 0, spi: 0 });
  const last = done.at(-1)!;
  const now = at(last), prev = at(done.at(-2));
  return {
    cpi: now.cpi, cpi_prev: prev.cpi, spi: now.spi, spi_prev: prev.spi,
    bac_aed: p.bacAed, eac_aed: p.bacAed / now.cpi, cost_variance_aed: last.ev! - last.ac!,
    open_change_orders: p.openChangeOrders, value_aed: p.changeValueAed, as_of: p.asOf, source: "Seeded sample data",
  };
}

const field = (fields: Field[], re: RegExp) => fields.find((f) => re.test(f.name))?.value ?? null;

export function checkDocument(docType: string, fields: Field[], pos: PurchaseOrder[]): Check[] {
  const out: Check[] = [];
  if (docType !== "invoice") return out;
  const ref = field(fields, /^po[ _]?(reference|number|no)/i)?.trim().toUpperCase() ?? null;
  const total = Number(field(fields, /^total/i)?.replace(/[^0-9.]/g, "") || NaN);
  const due = field(fields, /due[ _]?date/i);
  const po = pos.find((p) => p.id === ref);
  if (!ref) out.push({ rule: "po_present", severity: "fail", message: "No PO reference found." });
  else if (!po) {
    const near = pos.find((p) => p.id === "PO-" + ref.replace(/^PO-?/, "").replace(/O/g, "0"));
    out.push({ rule: "po_exists", severity: "fail", message: `PO "${ref}" not found.${near ? ` Did you mean ${near.id} (letter O vs zero)?` : ""}` });
  } else out.push({ rule: "po_exists", severity: "ok", message: `${po.id} found.` });
  if (po && Number.isFinite(total))
    out.push(total > po.openAed
      ? { rule: "po_amount", severity: "fail", message: `Total exceeds the open amount on ${po.id} by AED ${(total - po.openAed).toLocaleString("en-US")}.` }
      : { rule: "po_amount", severity: "ok", message: `Total is within the open amount on ${po.id}.` });
  if (!Number.isFinite(total)) out.push({ rule: "total_present", severity: "warn", message: "Total could not be read." });
  if (due && /^\d{4}-\d{2}-\d{2}$/.test(due) && due < today()) out.push({ rule: "due_date", severity: "warn", message: "Due date has passed." });
  return out;
}
