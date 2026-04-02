import { execFileSync } from "node:child_process";
import path from "node:path";

const projectRoot = process.cwd();

const runGit = (...args: string[]) =>
  execFileSync("git", args, {
    cwd: projectRoot,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
  });

const parseNullSeparated = (value: string) =>
  value
    .split("\0")
    .map((entry) => entry.trim())
    .filter(Boolean);

const parseLines = (value: string) =>
  value
    .split(/\r?\n/)
    .map((entry) => entry.trim())
    .filter(Boolean);

const isSensitivePath = (filePath: string) => {
  const normalized = filePath.replace(/\\/g, "/");
  const basename = path.posix.basename(normalized);

  if (normalized === ".env.example") {
    return false;
  }

  return (
    /^\.env(?:$|\.)/i.test(basename) ||
    /\.pem$/i.test(basename) ||
    normalized.startsWith("certificates/")
  );
};

const trackedFiles = parseNullSeparated(runGit("ls-files", "-z"));
const trackedSensitiveFiles = trackedFiles.filter(isSensitivePath);

const historyFiles = parseLines(runGit("log", "--all", "--name-only", "--pretty=format:"));
const historicalSensitiveFiles = Array.from(
  new Set(historyFiles.filter(isSensitivePath)),
).sort();

const failures: string[] = [];

if (trackedSensitiveFiles.length > 0) {
  failures.push(
    `Tracked sensitive files detected: ${trackedSensitiveFiles.join(", ")}`,
  );
}

if (historicalSensitiveFiles.length > 0) {
  failures.push(
    `Sensitive-looking files detected in git history: ${historicalSensitiveFiles.join(", ")}`,
  );
}

if (failures.length > 0) {
  console.error("Secret exposure checks failed.");
  for (const failure of failures) {
    console.error(`- ${failure}`);
  }
  console.error(
    "Rotate any real secrets that were ever stored in those files before clearing the finding.",
  );
  process.exitCode = 1;
} else {
  console.log("Secret exposure checks passed.");
  console.log("- No tracked .env/.pem/certificates artifacts were detected.");
  console.log("- No sensitive-looking file paths were found in git history.");
}
