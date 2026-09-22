import test from "node:test";
import assert from "node:assert/strict";
import { urlset } from "@/lib/site/sitemap";

// A lastmod that is now() on every fetch makes Google discard lastmod for the
// whole sitemap, so entries without a real timestamp must emit no tag at all.
test("omits lastmod when the entry has no real timestamp", () => {
  const xml = urlset([{ loc: "https://cinstit.md", changefreq: "daily", priority: 1 }]);
  assert.ok(!xml.includes("<lastmod>"));
});

test("keeps a real lastmod when one is supplied", () => {
  const xml = urlset([{ loc: "https://cinstit.md/product/x", lastmod: "2026-03-25T21:43:14.367Z" }]);
  assert.ok(xml.includes("<lastmod>2026-03-25T21:43:14.367Z</lastmod>"));
});
