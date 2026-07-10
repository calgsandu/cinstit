import test from "node:test";
import assert from "node:assert/strict";
import robots from "@/app/robots";

test("publishes the Cinstit sitemap even when the build uses a stub app URL", () => {
  assert.equal(robots().sitemap, "https://cinstit.md/sitemap.xml");
});
