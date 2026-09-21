import fs from "node:fs";
import path from "node:path";

const projectRoot = process.cwd();

const readFile = (relativePath: string) =>
  fs.readFileSync(path.join(projectRoot, relativePath), "utf8");

const packageJson = JSON.parse(readFile("package.json")) as {
  scripts?: Record<string, string>;
};

const envExample = readFile(".env.example");
const middleware = readFile("middleware.ts");
const nextConfig = readFile("next.config.ts");
const adminMutation = readFile("src/lib/security/admin-mutation.ts");
const publicMutation = readFile("src/lib/security/public-mutation.ts");
const maibCallbackRoute = readFile("src/app/api/payments/maib/callback/route.ts");
const securityWorkflow = readFile(".github/workflows/security-checks.yml");
const ciWorkflow = readFile(".github/workflows/ci.yml");

const requiredScripts = [
  "security:static",
  "audit:secrets",
  "audit:repo",
  "audit:inventory",
  "test:auth",
  "test:security",
  "security:e2e",
];

const requiredEnvNames = [
  "DATABASE_URL",
  "BETTER_AUTH_SECRET",
  "GOOGLE_CLIENT_ID",
  "GOOGLE_CLIENT_SECRET",
  "APP_URL",
  "NEXT_PUBLIC_APP_URL",
  "TRUSTED_CLIENT_IP_HEADER",
  "PAYMENT_RESULT_TOKEN_SECRET",
  "GUEST_CART_TOKEN_SECRET",
  "MAIB_PROJECT_ID",
  "MAIB_PROJECT_SECRET",
  "MAIB_SIGNATURE_KEY",
  "MAIB_RECONCILE_SECRET",
  "MAIB_OPERATIONS_SECRET",
  "CLOUDINARY_CLOUD_NAME",
  "CLOUDINARY_API_KEY",
  "CLOUDINARY_API_SECRET",
  "RESEND_API_KEY",
];

const requiredDocs = [
  "docs/security/README.md",
  "docs/security/repo-baseline.md",
  "docs/security/external-footprint-checklist.md",
  "docs/security/staging-validation-checklist.md",
  "docs/security/audit-workbook.md",
];

const failures: string[] = [];

for (const scriptName of requiredScripts) {
  if (!packageJson.scripts?.[scriptName]) {
    failures.push(`Missing package script: ${scriptName}`);
  }
}

for (const envName of requiredEnvNames) {
  if (!envExample.includes(`${envName}=`)) {
    failures.push(`.env.example is missing ${envName}`);
  }
}

for (const docPath of requiredDocs) {
  if (!fs.existsSync(path.join(projectRoot, docPath))) {
    failures.push(`Missing security audit document: ${docPath}`);
  }
}

if (!middleware.includes("Content-Security-Policy")) {
  failures.push("middleware.ts no longer applies a Content-Security-Policy header.");
}

if (!middleware.includes("buildAuthDialogHomePath")) {
  failures.push("middleware.ts no longer protects account/admin redirects through the auth dialog helper.");
}

for (const header of [
  "Strict-Transport-Security",
  "X-Content-Type-Options",
  "X-Frame-Options",
  "Permissions-Policy",
  "Cross-Origin-Opener-Policy",
]) {
  if (!nextConfig.includes(header)) {
    failures.push(`next.config.ts is missing ${header}.`);
  }
}

for (const primitive of ["enforceSameOrigin", "idempotency", "rate_limit"]) {
  if (!adminMutation.includes(primitive)) {
    failures.push(`src/lib/security/admin-mutation.ts is missing ${primitive}.`);
  }
  if (!publicMutation.includes(primitive)) {
    failures.push(`src/lib/security/public-mutation.ts is missing ${primitive}.`);
  }
}

if (!maibCallbackRoute.includes("createSlidingWindowRateLimiter")) {
  failures.push("MAIB callback route no longer applies the sliding-window rate limiter.");
}

if (!securityWorkflow.includes("static-security:")) {
  failures.push("security-checks workflow is missing the static-security job.");
}

if (!securityWorkflow.includes("auth-security:")) {
  failures.push("security-checks workflow is missing the auth-security job.");
}

if (!securityWorkflow.includes("e2e-security:")) {
  failures.push("security-checks workflow is missing the e2e-security job.");
}

const workflowPermissionsPattern = /^\s*permissions:\s*\n\s+contents:\s*read/m;
if (!workflowPermissionsPattern.test(securityWorkflow)) {
  failures.push("security-checks workflow is missing a least-privilege permissions block.");
}

if (!workflowPermissionsPattern.test(ciWorkflow)) {
  failures.push("ci workflow is missing a least-privilege permissions block.");
}

if (failures.length > 0) {
  console.error("Repo security baseline checks failed.");
  for (const failure of failures) {
    console.error(`- ${failure}`);
  }
  process.exitCode = 1;
} else {
  console.log("Repo security baseline checks passed.");
  console.log(`- Verified ${requiredScripts.length} package scripts.`);
  console.log(`- Verified ${requiredEnvNames.length} documented environment variables.`);
  console.log(`- Verified ${requiredDocs.length} security audit documents.`);
}
