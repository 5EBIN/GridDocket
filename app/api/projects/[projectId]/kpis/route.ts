import { ALL, found, route } from "@/lib/api";
import { db } from "@/lib/db";
import { kpis } from "@/lib/rules";
export const GET = route<{ projectId: string }>(ALL, async ({ params }) => {
  const p = found((await db().projects()).find((x) => x.id === params.projectId));
  const late = (await db().milestones(p.id)).map((m) => (Date.parse(m.forecast) - Date.parse(m.planned)) / 864e5);
  return { ...kpis(p, await db().periods(p.id)), schedule_variance_days: 0 - Math.max(0, ...late) };
});
