import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import test from "node:test";

const projectRoot = process.cwd();
const sourceRoot = path.join(projectRoot, "src");
const allowedFiles = new Set([
  path.join(sourceRoot, "app", "(site)", "layout.tsx"),
  path.join(sourceRoot, "app", "(site)", "categorie", "[slug]", "page.tsx"),
  path.join(sourceRoot, "app", "(site)", "product", "[slug]", "page.tsx"),
]);

const collectSourceFiles = (dir: string): string[] => {
  const entries = readdirSync(dir);
  const files: string[] = [];

  for (const entry of entries) {
    const fullPath = path.join(dir, entry);
    const stats = statSync(fullPath);

    if (stats.isDirectory()) {
      files.push(...collectSourceFiles(fullPath));
      continue;
    }

    if (fullPath.endsWith(".ts") || fullPath.endsWith(".tsx")) {
      files.push(fullPath);
    }
  }

  return files;
};

test("dangerouslySetInnerHTML stays limited to the approved JSON-LD helper", () => {
  const dangerousHtmlUsagePattern = /\bdangerouslySetInnerHTML\s*=\s*\{\{/;

  const offenders = collectSourceFiles(sourceRoot).filter((filePath) => {
    if (allowedFiles.has(filePath)) {
      return false;
    }

    return dangerousHtmlUsagePattern.test(readFileSync(filePath, "utf8"));
  });

  assert.deepEqual(offenders, []);
});
