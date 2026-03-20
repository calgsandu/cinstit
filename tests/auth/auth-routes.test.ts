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

test("credentials callback finalizes session and redirects to sanitized redirectTo", async () => {
  const finalizeCalls: string[] = [];
  const { GET } = loadWithMocks<CallbackRouteModule>(callbackRouteModulePath, {
      "@/features/storefront/server": {
        finalizeAuthenticatedSession: async (userId: string) => {
          finalizeCalls.push(userId);
          return { success: true, userId };
        },
      },
      "@/features/storefront/lib/auth-dialog": authDialog,
      "@/lib/server/auth-session": {
        getAuthenticatedUserId: async () => "user_123",
      },
    });

  const response = await GET(
    new NextRequest(
      "https://cinstit.test/auth/callback?redirectTo=%2Faccount%3Ftab%3Dorders",
    ),
  );

  assert.equal(response.status, 307);
  assert.equal(
    response.headers.get("location"),
    "https://cinstit.test/account?tab=orders",
  );
  assert.deepEqual(finalizeCalls, ["user_123"]);
});

test("callback without an authenticated session redirects to auth dialog with session error", async () => {
  let finalizeCalled = false;
  const { GET } = loadWithMocks<CallbackRouteModule>(callbackRouteModulePath, {
      "@/features/storefront/server": {
        finalizeAuthenticatedSession: async () => {
          finalizeCalled = true;
          return { success: true, userId: "unused" };
        },
      },
      "@/features/storefront/lib/auth-dialog": authDialog,
      "@/lib/server/auth-session": {
        getAuthenticatedUserId: async () => null,
      },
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
  assert.equal(finalizeCalled, false);
});

test("google start success redirects to provider and forwards Set-Cookie headers", async () => {
  const fetchCalls: Array<{ url: string; init: RequestInit | undefined }> = [];
  const originalFetch = globalThis.fetch;

  globalThis.fetch = (async (input, init) => {
    fetchCalls.push({
      url: input instanceof URL ? input.toString() : String(input),
      init,
    });

    return {
      ok: true,
      headers: {
        getSetCookie: () => ["neon_session=abc; Path=/; HttpOnly; SameSite=Lax"],
      },
      json: async () => ({
        redirect: true,
        url: "https://accounts.google.com/o/oauth2/v2/auth",
      }),
    } as Response;
  }) as typeof fetch;

  try {
    const { GET } = loadWithMocks<GoogleStartRouteModule>(
      googleStartRouteModulePath,
      {
        "@/features/storefront/lib/auth-dialog": authDialog,
      },
    );

    const response = await GET(
      new NextRequest(
        "https://cinstit.test/auth/google/start?redirectTo=%2Faccount",
      ),
    );

    assert.equal(response.status, 307);
    assert.equal(
      response.headers.get("location"),
      "https://accounts.google.com/o/oauth2/v2/auth",
    );
    assert.match(response.headers.get("set-cookie") ?? "", /neon_session=abc/);

    assert.equal(fetchCalls.length, 1);
    assert.equal(fetchCalls[0]?.url, "https://cinstit.test/api/auth/sign-in/social");
    assert.equal(fetchCalls[0]?.init?.method, "POST");
    assert.match(String(fetchCalls[0]?.init?.body ?? ""), /"provider":"google"/);
  } finally {
    globalThis.fetch = originalFetch;
  }
});
