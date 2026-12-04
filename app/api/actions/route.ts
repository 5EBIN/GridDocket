import { HttpError, route, WORK } from "@/lib/api";
import { db, type Action } from "@/lib/db";
import { isOverdue } from "@/lib/rules";
export const dynamic = "force-dynamic";
// Site users see only their own role's tasks.
export const GET = route(WORK, async ({ user }) =>
  (await db().actions()).filter((a) => user.role !== "site" || a.owner === "site").map((a) => ({ ...a, overdue: isOverdue(a) })));
export const POST = route(WORK, async ({ req, user }) => {
  const b = await req.json();
  const title = String(b.title ?? "").trim().slice(0, 300);
  if (!title || !["pm", "site", "admin"].includes(b.owner) || !/^\d{4}-\d{2}-\d{2}$/.test(b.due)) throw new HttpError(400, "Title, owner and due date are required");
  if (!(await db().projects()).some((p) => p.id === b.project_id)) throw new HttpError(400, "Choose a project");
  const action: Action = { id: crypto.randomUUID(), projectId: b.project_id, title, owner: b.owner, due: b.due, status: "open", sourceDocumentId: null, sourcePage: null, quote: null, note: null, updatedAt: new Date().toISOString() };
  await db().saveAction(action);
  await db().audit(user.email, "created action", action.id);
  return action;
});
