import assert from "node:assert/strict";
import path from "node:path";
import test from "node:test";
import { NextRequest } from "next/server";
import * as authDialog from "../../src/features/storefront/lib/auth-dialog";
import { loadWithMocks } from "./helpers/module-mocks";

type FinalizeModule = {
  finalizeAuthenticatedSession: (
    fallbackUserId?: string | null,
  ) => Promise<{ success: boolean; error?: string; userId?: string }>;
};

type MiddlewareModule = {
  config: { matcher: string[] };
  default: (request: NextRequest) => Promise<Response>;
};

const finalizeAuthModulePath = path.join(
  process.cwd(),
  ".tmp-tests/src/features/storefront/server/auth.js",
);
const middlewareModulePath = path.join(process.cwd(), ".tmp-tests/middleware.js");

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

test("finalizeAuthenticatedSession keeps login alive when guest merge throws", async () => {
  const consoleErrors: unknown[] = [];
  let clearCartCalls = 0;
  const revalidatedPaths: string[] = [];
  const originalConsoleError = console.error;

  console.error = (...args: unknown[]) => {
    consoleErrors.push(args);
  };

  try {
    const { finalizeAuthenticatedSession } = loadWithMocks<FinalizeModule>(
      finalizeAuthModulePath,
      {
        "@/features/commerce/server/guest-commerce-merge": {
          mergeGuestCommerceIntoAuthenticatedUser: async () => {
            throw new Error("merge failed");
          },
        },
        "@/lib/server/cart-session": {
          clearCartUserId: async () => {
            clearCartCalls += 1;
          },
          getExistingCartUserId: async () => "guest_abc",
        },
        "@/lib/server/auth-session": {
          getAuthenticatedUserId: async () => "user_123",
        },
        "@/lib/server/user-security": {
          ensureUserSecurityState: async () => ({
            userId: "user_123",
            role: "user",
            banned: false,
            createdAt: null,
            updatedAt: null,
            updatedBy: "test",
          }),
        },
        "next/cache": {
          revalidatePath: (path: string) => {
            revalidatedPaths.push(path);
          },
        },
      },
    );

    const result = await finalizeAuthenticatedSession("user_123");

    assert.equal(result.success, true);
    assert.equal(result.userId, "user_123");
    assert.equal(clearCartCalls, 0);
    assert.equal(consoleErrors.length, 1);
    assert.deepEqual(revalidatedPaths, ["/", "/account", "/cart", "/wishlist"]);
  } finally {
    console.error = originalConsoleError;
  }
});

test("finalizeAuthenticatedSession clears the guest cookie after a successful merge attempt", async () => {
  let clearCartCalls = 0;

  const { finalizeAuthenticatedSession } = loadWithMocks<FinalizeModule>(
    finalizeAuthModulePath,
    {
      "@/features/commerce/server/guest-commerce-merge": {
        mergeGuestCommerceIntoAuthenticatedUser: async () => false,
      },
      "@/lib/server/cart-session": {
        clearCartUserId: async () => {
          clearCartCalls += 1;
        },
        getExistingCartUserId: async () => "guest_abc",
      },
      "@/lib/server/auth-session": {
        getAuthenticatedUserId: async () => "user_123",
      },
      "@/lib/server/user-security": {
        ensureUserSecurityState: async () => ({
          userId: "user_123",
          role: "user",
          banned: false,
          createdAt: null,
          updatedAt: null,
          updatedBy: "test",
        }),
      },
      "next/cache": {
        revalidatePath: () => {},
      },
    },
  );

  const result = await finalizeAuthenticatedSession("user_123");

  assert.equal(result.success, true);
  assert.equal(result.userId, "user_123");
  assert.equal(clearCartCalls, 1);
});

// `better-auth/cookies` este ESM-only, iar testele ruleaza pe CommonJS, deci
// il inlocuim cu o implementare minima: middleware-ul face oricum doar o
// verificare optimista de prezenta a cookie-ului.
const sessionCookieMock = (sessionToken: string | null) => ({
  getSessionCookie: () => sessionToken,
});

const loadMiddleware = (sessionToken: string | null) =>
  loadWithMocks<MiddlewareModule>(middlewareModulePath, {
    "@/features/storefront/lib/auth-dialog": authDialog,
    "better-auth/cookies": sessionCookieMock(sessionToken),
  });

test("middleware redirects unauthenticated account traffic to auth dialog URL", async () => {
  await withEnv({ NODE_ENV: "development" }, async () => {
    const middlewareModule = loadMiddleware(null);

    const response = await middlewareModule.default(
      new NextRequest("https://cinstit.test/account/orders?step=1"),
    );

    assert.deepEqual(middlewareModule.config.matcher, [
      "/((?!_next/static|_next/image|favicon\\.ico).*)",
    ]);
    assert.equal(
      response.headers.get("location"),
      "https://cinstit.test/?authDialog=1&authMode=sign-in&redirectTo=%2Faccount%2Forders%3Fstep%3D1",
    );
    assert.match(
      response.headers.get("content-security-policy") ?? "",
      /default-src 'self'/,
    );
  });
});

test("middleware lets a request with a session cookie through to the page", async () => {
  await withEnv({ NODE_ENV: "development" }, async () => {
    const middlewareModule = loadMiddleware("signed-session-token");

    const response = await middlewareModule.default(
      new NextRequest("https://cinstit.test/account/orders?step=1"),
    );

    // Validarea reala se face in pagina, nu aici; middleware-ul doar nu mai
    // trimite utilizatorul la dialogul de login.
    assert.equal(response.headers.get("location"), null);
    assert.match(
      response.headers.get("content-security-policy") ?? "",
      /default-src 'self'/,
    );
  });
});

test("middleware never gates public traffic on the session cookie", async () => {
  await withEnv({ NODE_ENV: "development" }, async () => {
    const middlewareModule = loadMiddleware(null);

    const response = await middlewareModule.default(
      new NextRequest("https://cinstit.test/produs/ceva"),
    );

    assert.equal(response.headers.get("location"), null);
  });
});
