import { ALL, route } from "@/lib/api";
export const GET = route(ALL, async ({ user }) => ({ id: user.id, name: user.name, email: user.email, role: user.role }));
