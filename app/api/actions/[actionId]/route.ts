import { found, HttpError, route, WORK } from "@/lib/api";
import { db } from "@/lib/db";
export const PATCH = route<{ actionId: string }>(WORK, async ({ req, user, params }) => {
  const a = found(await db().action(params.actionId));
  const { status } = await req.json();
  if (user.role === "site" && (a.owner !== "site" || status !== "submitted" || a.status !== "open")) throw new HttpError(403, "You can only submit your own open tasks");
  if (!["open", "submitted", "done"].includes(status)) throw new HttpError(400, "Bad status");
  Object.assign(a, { status, updatedAt: new Date().toISOString() });
  await db().saveAction(a);
  await db().audit(user.email, `action ${status}`, a.id);
  return a;
});
