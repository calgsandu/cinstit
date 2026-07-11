import test from "node:test";
import assert from "node:assert/strict";
import { isBlockedCrawlerUserAgent } from "@/lib/security/bot-policy";

test("blocks AhrefsBot case-insensitively", () => {
  assert.equal(isBlockedCrawlerUserAgent("Mozilla/5.0 AhrefsBot/7.0"), true);
  assert.equal(isBlockedCrawlerUserAgent("ahrefsbot"), true);
});

test("blocks SemrushBot case-insensitively", () => {
  assert.equal(
    isBlockedCrawlerUserAgent(
      "Mozilla/5.0 (compatible; SemrushBot/7~bl; +http://www.semrush.com/bot.html)",
    ),
    true,
  );
  assert.equal(isBlockedCrawlerUserAgent("semrushbot"), true);
});

test("allows Googlebot, browsers, and missing user agents", () => {
  assert.equal(isBlockedCrawlerUserAgent("Googlebot/2.1"), false);
  assert.equal(isBlockedCrawlerUserAgent("Mozilla/5.0 Chrome/150"), false);
  assert.equal(isBlockedCrawlerUserAgent(null), false);
});
