import test from "node:test";
import assert from "node:assert/strict";
import robots from "@/app/robots";

test("publishes the Cinstit sitemap even when the build uses a stub app URL", () => {
  assert.equal(robots().sitemap, "https://cinstit.md/sitemap.xml");
});

test("asks AhrefsBot and SemrushBot not to crawl the storefront", () => {
  const rules = robots().rules;
  assert.ok(Array.isArray(rules));
  assert.deepEqual(
    rules.slice(0, 2),
    [
      { userAgent: "AhrefsBot", disallow: "/" },
      { userAgent: "SemrushBot", disallow: "/" },
    ],
  );
});
