// Every data route checks the session and role here.
import { getAuth } from "./auth";
import type { Role } from "./db/types";

export type User = { id: string; name: string; email: string; role: Role };
export const WORK: Role[] = ["admin", "pm", "site"];
export const MGR: Role[] = ["admin", "pm"];
export const ALL: Role[] = ["admin", "pm", "site", "client"];
export class HttpError extends Error { constructor(public status: number, message: string) { super(message); } }

export function route<P = {}>(roles: Role[], handler: (ctx: { req: Request; user: User; params: P }) => Promise<unknown>) {
  return async (req: Request, ctx: { params: Promise<any> }) => {
    try {
      const session = await (await getAuth()).api.getSession({ headers: req.headers });
      if (!session) throw new HttpError(401, "Sign in first");
      const user = session.user as unknown as User;
      if (!roles.includes(user.role)) throw new HttpError(403, "Your role cannot do this");
      const out = await handler({ req, user, params: (await ctx.params) as P });
      return out instanceof Response ? out : Response.json(out);
    } catch (e: any) {
      if (!(e instanceof HttpError)) console.error(e?.message);
      return Response.json({ error: e.message ?? "Failed" }, { status: e.status ?? 500 });
    }
  };
}
export const found = <T>(v: T | null | undefined): T => { if (!v) throw new HttpError(404, "Not found"); return v; };
