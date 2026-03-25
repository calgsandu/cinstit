import { z } from "zod";

export type AdminValidationResult = {
  summary: string;
  lines: string[];
  fieldErrors: Record<string, string[]>;
};

export class AdminValidationError extends Error {
  result: AdminValidationResult;

  constructor(result: AdminValidationResult) {
    super(formatAdminValidationToast(result));
    this.name = "AdminValidationError";
    this.result = result;
  }
}

type AdminValidationOptions = {
  summary?: string;
  fieldMap?: Record<string, string>;
  formatPath?: (path: readonly PropertyKey[]) => string;
  maxVisibleLines?: number;
};

const DEFAULT_SUMMARY = "Verifica datele introduse:";
const DEFAULT_MAX_VISIBLE_LINES = 8;

export const normalizeIssuePath = (path: readonly PropertyKey[]) =>
  path
    .map((segment) =>
      typeof segment === "number" ? String(segment) : String(segment),
    )
    .join(".");

const humanizeSegment = (segment: string) =>
  segment
    .replace(/\./g, " ")
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/_/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/^./, (char) => char.toUpperCase());

const defaultFormatPath = (
  path: readonly PropertyKey[],
  fieldMap?: Record<string, string>,
) => {
  if (path.length === 0) return "Formular";

  const normalizedPath = normalizeIssuePath(path);
  const mapped = fieldMap?.[normalizedPath];
  if (mapped) return mapped;

  return path
    .map((segment) =>
      typeof segment === "number"
        ? `Element ${segment + 1}`
        : humanizeSegment(String(segment)),
    )
    .join(" > ");
};

export const toFieldErrorMap = (
  issues: readonly z.ZodIssue[],
): Record<string, string[]> => {
  const fieldErrors = new Map<string, Set<string>>();

  for (const issue of issues) {
    const key = normalizeIssuePath(issue.path);
    const errorKey = key || "_root";
    const existing = fieldErrors.get(errorKey) ?? new Set<string>();
    existing.add(issue.message);
    fieldErrors.set(errorKey, existing);
  }

  return Object.fromEntries(
    [...fieldErrors.entries()].map(([key, value]) => [key, [...value]]),
  );
};

export const createAdminValidationResult = (
  error: z.ZodError,
  options: AdminValidationOptions = {},
): AdminValidationResult => {
  const summary = options.summary ?? DEFAULT_SUMMARY;
  const formatPath =
    options.formatPath ??
    ((path: readonly PropertyKey[]) => defaultFormatPath(path, options.fieldMap));

  const lines = Array.from(
    new Set(
      error.issues.map((issue) => {
        const pathLabel = formatPath(issue.path);
        return pathLabel ? `${pathLabel}: ${issue.message}` : issue.message;
      }),
    ),
  );

  return {
    summary,
    lines,
    fieldErrors: toFieldErrorMap(error.issues),
  };
};

export const formatAdminValidationToast = (
  result: AdminValidationResult,
  maxVisibleLines = DEFAULT_MAX_VISIBLE_LINES,
) => {
  const visibleLines = result.lines.slice(0, maxVisibleLines);
  const extraCount = result.lines.length - visibleLines.length;

  return [
    result.summary,
    ...visibleLines.map((line, index) => `${index + 1}. ${line}`),
    ...(extraCount > 0 ? [`+ inca ${extraCount} probleme.`] : []),
  ].join("\n");
};

export const validateAdminInput = <T>(
  schema: z.ZodType<T>,
  payload: unknown,
  options?: AdminValidationOptions,
) => {
  const parsed = schema.safeParse(payload);
  if (parsed.success) {
    return parsed.data;
  }

  throw new AdminValidationError(
    createAdminValidationResult(parsed.error, options),
  );
};

export const getAdminFieldError = (
  fieldErrors: Record<string, string[]> | null | undefined,
  key: string,
) => fieldErrors?.[key]?.[0] ?? null;

export const hasAdminFieldError = (
  fieldErrors: Record<string, string[]> | null | undefined,
  key: string,
) => Boolean(getAdminFieldError(fieldErrors, key));
