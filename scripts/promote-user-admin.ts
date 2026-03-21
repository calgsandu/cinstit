import "dotenv/config";

import { Pool, neonConfig } from "@neondatabase/serverless";

if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL is not defined.");
}

if (!globalThis.WebSocket) {
  throw new Error("WebSocket is not available in this runtime.");
}

neonConfig.webSocketConstructor = globalThis.WebSocket;

const getEmailArg = () => {
  const email = process.argv[2]?.trim().toLowerCase();
  if (!email) {
    throw new Error("Usage: pnpm user:promote-admin <email>");
  }

  return email;
};

const main = async () => {
  const email = getEmailArg();
  const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
  });

  try {
    const result = await pool.query<{ id: string; email: string }>(
      `
        update neon_auth."user"
        set
          role = 'admin',
          banned = false
        where lower(email) = $1
        returning id::text as id, email
      `,
      [email],
    );

    const user = result.rows[0];
    if (!user) {
      throw new Error(`No auth user found for email ${email}.`);
    }

    await pool.query(
      `
        insert into public.user_security_state (
          user_id,
          role,
          banned,
          created_at,
          updated_at,
          updated_by
        )
        values ($1, 'admin', false, now(), now(), 'promote-user-admin')
        on conflict (user_id) do update
        set
          role = 'admin',
          banned = false,
          updated_at = now(),
          updated_by = 'promote-user-admin'
      `,
      [user.id],
    );

    console.info({
      event: "user_promoted_to_admin",
      userId: user.id,
      email: user.email,
    });
  } finally {
    await pool.end();
  }
};

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
