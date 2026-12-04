import { route, WORK } from "@/lib/api";
import { db } from "@/lib/db";
import { minConfidence } from "@/lib/rules";
export const dynamic = "force-dynamic";
export const GET = route(WORK, async () => (await db().documents()).map((d) => ({ ...d, confidence_min: minConfidence(d) })));
