import fs from "node:fs";
import path from "node:path";

const projectRoot = process.cwd();

const walk = (dir: string): string[] => {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  const files: string[] = [];

  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...walk(fullPath));
      continue;
    }

    files.push(fullPath);
  }

  return files;
};

const toPosixRelative = (value: string) =>
  path.relative(projectRoot, value).replace(/\\/g, "/");

const envNames = fs
  .readFileSync(path.join(projectRoot, ".env.example"), "utf8")
  .split(/\r?\n/)
  .map((line) => line.trim())
  .filter((line) => /^[A-Z0-9_]+=/.test(line))
  .map((line) => line.split("=")[0]);

const apiRoutes = walk(path.join(projectRoot, "src", "app", "api"))
  .filter((filePath) => filePath.endsWith("route.ts"))
  .map(toPosixRelative)
  .sort();

const adminPages = walk(path.join(projectRoot, "src", "app", "(admin)"))
  .filter((filePath) => filePath.endsWith("page.tsx"))
  .map(toPosixRelative)
  .sort();

const securityModules = walk(path.join(projectRoot, "src", "lib", "security"))
  .filter((filePath) => filePath.endsWith(".ts"))
  .map(toPosixRelative)
  .sort();

const workflows = walk(path.join(projectRoot, ".github", "workflows"))
  .filter((filePath) => filePath.endsWith(".yml"))
  .map(toPosixRelative)
  .sort();

const sections = [
  ["API routes", apiRoutes],
  ["Admin pages", adminPages],
  ["Security modules", securityModules],
  ["GitHub workflows", workflows],
];

console.log("# Security Inventory");
console.log("");
console.log(`Generated from repo state at ${new Date().toISOString()}.`);
console.log("");
console.log("## Environment Variables");
console.log("");
for (const envName of envNames) {
  console.log(`- ${envName}`);
}

for (const [title, entries] of sections) {
  console.log("");
  console.log(`## ${title}`);
  console.log("");
  for (const entry of entries) {
    console.log(`- ${entry}`);
  }
}
