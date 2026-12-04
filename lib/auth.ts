// Better Auth inside the Next server, on its own SQLite file. For Postgres, pass a pg Pool as `database`.
// Sessions are opaque tokens in signed cookies, checked against the database on every request.
import { mkdirSync } from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { betterAuth, type BetterAuthOptions } from "better-auth";
import { getMigrations } from "better-auth/db/migration";
import type { Role } from "./db/types";

const DEMO_USERS: { email: string; name: string; role: Role }[] = [
  { email: "admin@example.com", name: "Khalid Noor", role: "admin" },
  { email: "pm@example.com", name: "Sara Ahmed", role: "pm" },
  { email: "site@example.com", name: "Omar Khalid", role: "site" },
  { email: "client@example.com", name: "Client Reviewer", role: "client" },
];

async function init() {
  const secret = process.env.BETTER_AUTH_SECRET;
  if (!secret) throw new Error("Set BETTER_AUTH_SECRET in .env.local");
  mkdirSync(path.join(process.cwd(), "data"), { recursive: true });
  const database = new DatabaseSync(path.join(process.cwd(), "data", "auth.db"));
  const options = {
    database,
    secret,
    baseURL: process.env.BETTER_AUTH_URL ?? "http://localhost:3000",
    trustedOrigins: ["http://localhost:3000", "http://127.0.0.1:3000"],
    emailAndPassword: { enabled: true, disableSignUp: true },
    user: { additionalFields: { role: { type: "string" as const, defaultValue: "client", input: false } } },
  } satisfies BetterAuthOptions;
  await (await getMigrations(options)).runMigrations();
  // Demo accounts, only when DEMO_PASSWORD is set.
  const password = process.env.DEMO_PASSWORD;
  if (password) {
    const seeder = betterAuth({ ...options, emailAndPassword: { enabled: true, autoSignIn: false } });
    for (const u of DEMO_USERS) {
      if (database.prepare("SELECT 1 FROM user WHERE email = ?").get(u.email)) continue;
      await seeder.api.signUpEmail({ body: { email: u.email, name: u.name, password } });
      database.prepare("UPDATE user SET role = ? WHERE email = ?").run(u.role, u.email);
    }
  }
  return betterAuth(options);
}

let ready: ReturnType<typeof init> | undefined;
export const getAuth = () => (ready ??= init());
