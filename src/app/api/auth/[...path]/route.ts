import { toNextJsHandler } from "better-auth/next-js";
import { auth } from "@/lib/server/auth";

/**
 * Endpoint-ul Better Auth.
 *
 * Cat timp auth-ul era gazduit de Neon, aici statea un wrapper care traducea
 * prefixele de cookie in ambele sensuri, pentru ca biblioteca Neon cerea
 * `__Secure-neon-auth.*` si in dev, unde browserul refuza prefixul fara HTTPS.
 * Serverul fiind acum local, Better Auth isi alege singur numele potrivit
 * contextului, deci nu mai e nimic de tradus.
 */
export const { GET, POST, PUT, PATCH, DELETE } = toNextJsHandler(auth);
