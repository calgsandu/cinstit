import assert from "node:assert/strict";
import path from "node:path";
import test from "node:test";
import { NextRequest } from "next/server";
import * as authDialog from "../../src/features/storefront/lib/auth-dialog";
import { loadWithMocks } from "./helpers/module-mocks";

type CallbackRouteModule = {
  GET: (request: NextRequest) => Promise<Response>;
};

type GoogleStartRouteModule = {
  GET: (request: NextRequest) => Promise<Response>;
};

const callbackRouteModulePath = path.join(
  process.cwd(),
  ".tmp-tests/src/app/auth/callback/route.js",
);
const googleStartRouteModulePath = path.join(
  process.cwd(),
  ".tmp-tests/src/app/auth/google/start/route.js",
);

const withEnv = async (
  overrides: Record<string, string | undefined>,
  run: () => Promise<void>,
) => {
  const previousValues = new Map<string, string | undefined>();

  for (const [key, value] of Object.entries(overrides)) {
    previousValues.set(key, process.env[key]);
    if (value === undefined) {
      delete process.env[key];
    } else {
      process.env[key] = value;
    }
  }

  try {
    await run();
  } finally {
    for (const [key, value] of previousValues.entries()) {
      if (value === undefined) {
        delete process.env[key];
      } else {
        process.env[key] = value;
      }
    }
  }
};

test("credentials callback exchanges the verifier, finalizes the session and forwards normalized cookies", async () => {
  const finalizeCalls: string[] = [];
  const fetchCalls: Array<{ url: string; headers: Headers }> = [];
  const originalFetch = globalThis.fetch;

  await withEnv(
    {
      NODE_ENV: "development",
      NEON_AUTH_BASE_URL: "https://neon.example",
      NEON_AUTH_URL: undefined,
    },
    async () => {
      globalThis.fetch = (async (input, init) => {
        fetchCalls.push({
          url: input instanceof URL ? input.toString() : String(input),
          headers: new Headers(init?.headers),
        });

        return {
          ok: true,
          headers: {
            getSetCookie: () => [
              "__Secure-neon-auth.session_token=abc; Path=/; HttpOnly; Secure; SameSite=None; Partitioned",
            ],
          },
          json: async () => ({
            user: { id: "user_123" },
          }),
        } as Response;
      }) as typeof fetch;

      const { GET } = loadWithMocks<CallbackRouteModule>(callbackRouteModulePath, {
      "@/features/storefront/server": {
        finalizeAuthenticatedSession: async (userId: string) => {
          finalizeCalls.push(userId);
          return { success: true, userId };
        },
      },
      "@/features/storefront/lib/auth-dialog": authDialog,
      });

      const response = await GET(
        new NextRequest(
          "https://cinstit.test/auth/callback?redirectTo=%2Faccount%3Ftab%3Dorders&neon_auth_session_verifier=test-verifier",
          {
            headers: {
              cookie: "neon-auth.session_challenge=challenge-cookie",
            },
          },
        ),
      );

      assert.equal(response.status, 307);
      assert.equal(
        response.headers.get("location"),
        "https://cinstit.test/account?tab=orders",
      );
      assert.match(
        response.headers.get("set-cookie") ?? "",
        /neon-auth\.session_token=abc/,
      );
      assert.deepEqual(finalizeCalls, ["user_123"]);
      assert.equal(
        fetchCalls[0]?.url,
        "https://neon.example/get-session?neon_auth_session_verifier=test-verifier",
      );
      assert.equal(
        fetchCalls[0]?.headers.get("cookie"),
        "__Secure-neon-auth.session_challenge=challenge-cookie",
      );
    },
  ).finally(() => {
    globalThis.fetch = originalFetch;
  });
});

test("callback without a verifier redirects to auth dialog with session error", async () => {
  const { GET } = loadWithMocks<CallbackRouteModule>(callbackRouteModulePath, {
    "@/features/storefront/server": {
      finalizeAuthenticatedSession: async () => {
        throw new Error("should not finalize without verifier");
      },
    },
    "@/features/storefront/lib/auth-dialog": authDialog,
  });

  const response = await GET(
    new NextRequest("https://cinstit.test/auth/callback?redirectTo=%2Faccount"),
  );

  assert.equal(response.status, 307);
  const location = response.headers.get("location");
  assert.ok(location);
  const url = new URL(location);
  assert.equal(url.pathname, "/");
  assert.equal(url.searchParams.get("authDialog"), "1");
  assert.equal(url.searchParams.get("authError"), "session");
  assert.equal(url.searchParams.get("redirectTo"), "/account");
});

test("google start success redirects to provider and forwards Set-Cookie headers", async () => {
  const fetchCalls: Array<{ url: string; init: RequestInit | undefined }> = [];
  const originalFetch = globalThis.fetch;

  try {
    await withEnv(
      {
        NODE_ENV: "development",
        NEON_AUTH_BASE_URL: "https://neon.example",
        NEON_AUTH_URL: undefined,
      },
      async () => {
        globalThis.fetch = (async (input, init) => {
          fetchCalls.push({
            url: input instanceof URL ? input.toString() : String(input),
            init,
          });

          return {
            ok: true,
            headers: {
              getSetCookie: () => [
                "__Secure-neon-auth.session_challenge=abc; Path=/; HttpOnly; Secure; SameSite=None; Partitioned",
              ],
            },
            json: async () => ({
              redirect: true,
              url: "https://accounts.google.com/o/oauth2/v2/auth",
            }),
          } as Response;
        }) as typeof fetch;

        const { GET } = loadWithMocks<GoogleStartRouteModule>(
          googleStartRouteModulePath,
          {
            "@/features/storefront/lib/auth-dialog": authDialog,
          },
        );

        const response = await GET(
          new NextRequest(
            "https://cinstit.test/auth/google/start?redirectTo=%2Faccount",
            {
              headers: {
                cookie: "neon-auth.session_token=dev-session-token",
              },
            },
          ),
        );

        assert.equal(response.status, 307);
        assert.equal(
          response.headers.get("location"),
          "https://accounts.google.com/o/oauth2/v2/auth",
        );
        assert.match(
          response.headers.get("set-cookie") ?? "",
          /neon-auth\.session_challenge=abc/,
        );

        assert.equal(fetchCalls.length, 1);
        assert.equal(fetchCalls[0]?.url, "https://neon.example/sign-in/social");
        assert.equal(fetchCalls[0]?.init?.method, "POST");

        const forwardedHeaders = new Headers(fetchCalls[0]?.init?.headers);
        assert.equal(
          forwardedHeaders.get("cookie"),
          "__Secure-neon-auth.session_token=dev-session-token",
        );

        const body = JSON.parse(String(fetchCalls[0]?.init?.body ?? "")) as {
          provider: string;
          callbackURL: string;
          errorCallbackURL: string;
        };
        assert.equal(body.provider, "google");
        assert.equal(
          body.callbackURL,
          "https://cinstit.test/auth/callback?redirectTo=%2Faccount",
        );
        assert.equal(
          body.errorCallbackURL,
          "https://cinstit.test/?authDialog=1&authMode=sign-in&redirectTo=%2Faccount&authError=google",
        );
      },
    );
  } finally {
    globalThis.fetch = originalFetch;
  }
});
