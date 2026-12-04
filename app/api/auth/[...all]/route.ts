import { getAuth } from "@/lib/auth";
export const runtime = "nodejs";
const handle = async (req: Request) => (await getAuth()).handler(req);
export { handle as GET, handle as POST };
