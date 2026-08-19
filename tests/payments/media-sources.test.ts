import assert from "node:assert/strict";
import test from "node:test";
import {
  getApprovedImageCspSources,
  getApprovedImageRemotePatterns,
  isApprovedImageUrl,
} from "../../src/lib/security/media-sources";
import {
  cloudinaryImagePresets,
  getCloudinaryImageProps,
  getCloudinaryPresetImageUrl,
  getCloudinaryTransformedImageUrl,
} from "../../src/lib/utils/cloudinary-image";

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
        {
          protocol: "https",
          hostname: "cdn-ultra.esempla.com",
          pathname: "/**",
        },
        {
          protocol: "https",
          hostname: "api.nexdistribution.md",
          pathname: "/**",
        },
        {
          protocol: "https",
          hostname: "img.logo.dev",
          pathname: "/**",
        },
        {
          protocol: "https",
          hostname: "www.google.com",
          pathname: "/**",
        },
      ]);
    },
  );
});

test("approved image CSP sources allow direct trusted external image links", () => {
  assert.deepEqual(getApprovedImageCspSources(), [
    "https://cdn-ultra.esempla.com",
    "https://api.nexdistribution.md",
    "https://img.logo.dev",
    "https://www.google.com",
  ]);
});

test("cloudinary product image urls can be transformed for catalog cards", () => {
  assert.equal(
    getCloudinaryTransformedImageUrl(
      "https://res.cloudinary.com/dimpoje9p/image/upload/v1/catalog/product.png",
      { width: 640, height: 640 },
    ),
    "https://res.cloudinary.com/dimpoje9p/image/upload/f_auto,q_auto,c_limit,w_640,h_640/v1/catalog/product.png",
  );

  assert.equal(
    getCloudinaryTransformedImageUrl(
      "https://res.cloudinary.com/dimpoje9p/image/upload/catalog/product.png",
      { width: 640, height: 640 },
    ),
    "https://res.cloudinary.com/dimpoje9p/image/upload/f_auto,q_auto,c_limit,w_640,h_640/catalog/product.png",
  );

  assert.equal(
    getCloudinaryTransformedImageUrl("/logoresized.png", { width: 640 }),
    "/logoresized.png",
  );

  assert.equal(
    getCloudinaryTransformedImageUrl("https://example.com/catalog/product.png", {
      width: 640,
    }),
    "https://example.com/catalog/product.png",
  );

  assert.equal(
    getCloudinaryTransformedImageUrl(
      "https://res.cloudinary.com/dimpoje9p/image/upload/f_auto,q_auto,c_limit,w_1200/v1/catalog/product.png",
      { width: 640, height: 640 },
    ),
    "https://res.cloudinary.com/dimpoje9p/image/upload/f_auto,q_auto,c_limit,w_640,h_640/v1/catalog/product.png",
  );
});

test("cloudinary named image presets generate bounded transforms", () => {
  const source = "https://res.cloudinary.com/dimpoje9p/image/upload/v1/catalog/product.png";

  for (const [preset, options] of Object.entries(cloudinaryImagePresets)) {
    const url = getCloudinaryPresetImageUrl(
      source,
      preset as keyof typeof cloudinaryImagePresets,
    );

    assert.match(url, /\/image\/upload\//);
    assert.match(url, /f_auto/);
    assert.match(url, /q_auto/);
    assert.match(url, new RegExp(`w_${options.width}`));

    if (options.height) {
      assert.match(url, new RegExp(`h_${options.height}`));
    }

    if (options.crop) {
      assert.match(url, new RegExp(options.crop));
    }
  }
});

test("product card and product gallery reuse the same cached transform", () => {
  const source = "https://res.cloudinary.com/dimpoje9p/image/upload/v1/catalog/product.png";

  assert.equal(
    getCloudinaryPresetImageUrl(source, "productGallery"),
    getCloudinaryPresetImageUrl(source, "productCard"),
  );
});

test("cloudinary image props mark only transformed Cloudinary urls as unoptimized", () => {
  assert.deepEqual(
    getCloudinaryImageProps(
      "https://res.cloudinary.com/dimpoje9p/image/upload/v1/catalog/product.png",
      "productCard",
    ),
    {
      src: "https://res.cloudinary.com/dimpoje9p/image/upload/f_auto,q_auto,c_limit,w_800,h_800/v1/catalog/product.png",
      unoptimized: true,
    },
  );

  assert.deepEqual(getCloudinaryImageProps("/logoresized.png", "productCard"), {
    src: "/logoresized.png",
    unoptimized: false,
  });
});
