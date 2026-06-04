import dotenv from "dotenv";

// Side-effect module: import this FIRST (before any module that reads env at
// import time, e.g. @/lib/db). Loads .env then .env.local (local overrides),
// matching Next.js precedence.
dotenv.config();
dotenv.config({ path: ".env.local", override: true });
