import { Pool, neonConfig } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-serverless";
import * as schema from "./schema";

if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL is not defined");
}

if (!globalThis.WebSocket) {
  throw new Error("WebSocket is not available in this runtime.");
}

neonConfig.webSocketConstructor = globalThis.WebSocket;

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  max: 10,
  idleTimeoutMillis: 30_000,
  connectionTimeoutMillis: 5_000,
});

export { pool };
export const db = drizzle({ client: pool, schema });
