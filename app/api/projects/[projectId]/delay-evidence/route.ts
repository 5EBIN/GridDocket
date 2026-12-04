import { ALL, route } from "@/lib/api";
import { db } from "@/lib/db";
import { isOverdue, today } from "@/lib/rules";
export const GET = route<{ projectId: string }>(ALL, async ({ user, params }) => {
  const milestones = (await db().milestones(params.projectId))
    .map((m) => ({ milestone: m.name, days_late: (Date.parse(m.forecast) - Date.parse(m.planned)) / 864e5, cause: `Forecast ${m.forecast} vs planned ${m.planned}`, source_document_id: null, page: null }))
    .filter((m) => m.days_late > 0);
  // Task text stays internal: clients see milestones only.
  const tasks = user.role === "client" ? [] : (await db().actions())
    .filter((a) => a.projectId === params.projectId && isOverdue(a))
    .map((a) => ({ milestone: a.title, days_late: Math.round((Date.parse(today()) - Date.parse(a.due!)) / 864e5), cause: a.quote ?? "Overdue task", source_document_id: a.sourceDocumentId, page: a.sourcePage }));
  return [...milestones, ...tasks];
});
