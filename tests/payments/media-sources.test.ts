import assert from "node:assert/strict";
import test from "node:test";
import {
  getApprovedImageRemotePatterns,
  isApprovedImageUrl,
} from "../../src/lib/security/media-sources";

const withMediaEnv = (
  values: Partial<Record<"APP_URL" | "CLOUDINARY_CLOUD_NAME" | "NODE_ENV", string>>,
  run: () => void,
) => {
  const previous = {
    APP_URL: process.env.APP_URL,
    CLOUDINARY_CLOUD_NAME: process.env.CLOUDINARY_CLOUD_NAME,
    NODE_ENV: process.env.NODE_ENV,
  };

  for (const [key, value] of Object.entries(values)) {
    if (value === undefined) {
      delete process.env[key];
    } else {
      process.env[key] = value;
    }
  }

  try {
    run();
  } finally {
    for (const [key, value] of Object.entries(previous)) {
      if (value === undefined) {
        delete process.env[key];
      } else {
        process.env[key] = value;
      }
    }
  }
};

test("approved image urls allow only the app origin and configured Cloudinary path", () => {
  withMediaEnv(
    {
      APP_URL: "https://cinstit.md",
      CLOUDINARY_CLOUD_NAME: "dimpoje9p",
      NODE_ENV: "production",
    },
    () => {
      assert.equal(isApprovedImageUrl("https://cinstit.md/uploads/banner.png"), true);
      assert.equal(
        isApprovedImageUrl(
          "https://res.cloudinary.com/dimpoje9p/image/upload/v1/catalog/product.png",
        ),
        true,
      );
      assert.equal(
        isApprovedImageUrl("https://res.cloudinary.com/other-cloud/image/upload/v1/test.png"),
        false,
      );
      assert.equal(isApprovedImageUrl("https://attacker.example/payload.png"), false);
      assert.equal(isApprovedImageUrl("http://cinstit.md/uploads/banner.png"), false);
    },
  );
});

test("approved remote image patterns stay restricted to trusted hosts", () => {
  withMediaEnv(
    {
      APP_URL: "https://cinstit.md",
      CLOUDINARY_CLOUD_NAME: "dimpoje9p",
      NODE_ENV: "production",
    },
    () => {
      const patterns = getApprovedImageRemotePatterns();

      assert.deepEqual(patterns, [
        {
          protocol: "https",
          hostname: "cinstit.md",
          pathname: "/**",
        },
        {
          protocol: "https",
          hostname: "res.cloudinary.com",
          pathname: "/dimpoje9p/**",
        },
      ]);
    },
  );
});
