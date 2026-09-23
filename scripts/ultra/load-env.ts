import dotenv from "dotenv";

// Side-effect module: import this FIRST (before any module that reads env at
// import time, e.g. @/lib/db). Loads .env then .env.local (local overrides),
// matching Next.js precedence.
dotenv.config();
dotenv.config({ path: ".env.local", override: true });

// .env.local inca arata spre Neon, dar productia e pe Postgres-ul din Contabo.
// TARGET_DATABASE_URL (ex. prin tunel SSH) castiga peste ambele fisiere.
if (process.env.TARGET_DATABASE_URL) {
  process.env.DATABASE_URL = process.env.TARGET_DATABASE_URL;
}
