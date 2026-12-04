import { ALL, route } from "@/lib/api";
import { db } from "@/lib/db";
export const dynamic = "force-dynamic";
export const GET = route(ALL, async () => (await db().projects()).map((p) => ({ id: p.id, name: p.name, voltage_kv: p.voltageKv })));
