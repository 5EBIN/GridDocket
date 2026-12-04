// Fictional sample data for Northfield Power Projects.
import type { Milestone, Period, Project, PurchaseOrder } from "./types";

export const projects: Project[] = [
  { id: "alreem", name: "Al Reem 400kV GIS", voltageKv: 400, bacAed: 189e6, openChangeOrders: 6, changeValueAed: 2.7e6, asOf: "2026-11-28" },
  { id: "jebel", name: "Jebel Ali 220kV", voltageKv: 220, bacAed: 96e6, openChangeOrders: 2, changeValueAed: 0.8e6, asOf: "2026-11-28" },
  { id: "mussafah", name: "Mussafah 132kV", voltageKv: 132, bacAed: 54e6, openChangeOrders: 1, changeValueAed: 0.2e6, asOf: "2026-11-28" },
];
const months = ["2026-06", "2026-07", "2026-08", "2026-09", "2026-10", "2026-11", "2026-12", "2027-01", "2027-02", "2027-03"];
const planned = [0.03, 0.08, 0.18, 0.3, 0.44, 0.58, 0.71, 0.83, 0.93, 1];
const curve = (p: Project, spi: number, cpi: number): Period[] =>
  months.map((period, i) => {
    const pv = Math.round(p.bacAed * planned[i]);
    const ev = i < 6 ? Math.round(pv * spi) : null;
    return { projectId: p.id, period, pv, ev, ac: ev === null ? null : Math.round(ev / cpi) };
  });
export const periods = [...curve(projects[0], 0.91, 0.96), ...curve(projects[1], 0.97, 0.99), ...curve(projects[2], 1.01, 1.02)];
export const milestones: Milestone[] = [
  { projectId: "alreem", name: "GIS factory test", planned: "2026-10-20", forecast: "2026-11-27" },
  { projectId: "alreem", name: "Cable route drawings", planned: "2026-11-16", forecast: "2026-11-25" },
  { projectId: "jebel", name: "Transformer delivery", planned: "2026-12-15", forecast: "2026-12-19" },
  { projectId: "mussafah", name: "Civil works complete", planned: "2026-11-30", forecast: "2026-11-30" },
];
export const purchaseOrders: PurchaseOrder[] = [
  { id: "PO-2201", projectId: "alreem", vendor: "Gulf Cables LLC", openAed: 3_300_000 },
  { id: "PO-2202", projectId: "alreem", vendor: "Example Switchgear FZE", openAed: 12_000_000 },
];
