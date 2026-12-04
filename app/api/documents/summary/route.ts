import { route, WORK } from "@/lib/api";
import { db } from "@/lib/db";
import { minConfidence, tier } from "@/lib/rules";
export const dynamic = "force-dynamic";
export const GET = route(WORK, async () => {
  const docs = await db().documents();
  const pct = (t: string) => (docs.length ? Math.round((100 * docs.filter((d) => tier(minConfidence(d)) === t).length) / docs.length) : 0);
  return {
    awaiting_review: docs.filter((d) => d.status === "review" || d.status === "manual").length,
    auto_accept_pct: pct("auto"), review_pct: pct("review"), manual_pct: pct("manual"),
  };
});
