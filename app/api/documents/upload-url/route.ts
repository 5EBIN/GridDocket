import { route, WORK } from "@/lib/api";
// Seam for S3: return a presigned POST here and the browser uploads straight to the bucket.
export const POST = route(WORK, async () => ({ url: "/api/documents/upload", fields: {} }));
