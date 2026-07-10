import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

test("health liveness endpoint never queries the database", () => {
  const source = fs.readFileSync(
    path.join(process.cwd(), "src/app/api/health/route.ts"),
    "utf8",
  );

  assert.doesNotMatch(source, /@\/lib\/db/);
  assert.doesNotMatch(source, /select\s+1/i);
  assert.match(source, /status:\s*"ok"/);
});
