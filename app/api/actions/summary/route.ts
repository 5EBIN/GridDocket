import { ALL, route } from "@/lib/api";
import { db } from "@/lib/db";
import { isOverdue } from "@/lib/rules";
export const dynamic = "force-dynamic";
export const GET = route(ALL, async () => {
  const all = await db().actions();
  const week = new Date(Date.now() - 7 * 864e5).toISOString();
  return { overdue: all.filter(isOverdue).length, closed_week: all.filter((a) => a.status === "done" && a.updatedAt > week).length };
});
