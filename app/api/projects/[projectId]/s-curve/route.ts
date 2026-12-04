import { ALL, route } from "@/lib/api";
import { db } from "@/lib/db";
export const GET = route<{ projectId: string }>(ALL, async ({ params }) =>
  (await db().periods(params.projectId)).map((p) => ({ period: p.period, planned_value: p.pv, earned_value: p.ev, actual_cost: p.ac })));
