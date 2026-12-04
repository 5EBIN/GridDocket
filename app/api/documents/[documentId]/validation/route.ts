import { found, route, WORK } from "@/lib/api";
import { db } from "@/lib/db";
export const GET = route<{ documentId: string }>(WORK, async ({ params }) => found(await db().document(params.documentId)).checks);
