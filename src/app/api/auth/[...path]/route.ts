import { auth } from "@/lib/server/neon-auth";

export const { GET, POST, PUT, DELETE, PATCH } = auth.handler();
