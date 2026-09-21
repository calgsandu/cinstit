import { Pool } from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
import * as schema from "./schema";

if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL is not defined");
}

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  max: 10,
  idleTimeoutMillis: 30_000,
  connectionTimeoutMillis: 5_000,
});

// An idle client that loses its connection (Postgres restart, network blip)
// emits `error` on the pool.  Without a listener Node treats it as an unhandled
// error and kills the process, so the whole site would go down whenever the
// database container restarts.
pool.on("error", (error) => {
  console.error("[db] idle client error:", error.message);
});

export { pool };
export const db = drizzle({ client: pool, schema });
