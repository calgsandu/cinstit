import { headers } from "next/headers";
import { db } from "@/lib/db";
import { adminAuditLog } from "@/lib/db/schema";
import { getRequestFingerprint } from "@/lib/security/client-request";

type JsonValue =
  | string
  | number
  | boolean
  | null
  | JsonValue[]
  | { [key: string]: JsonValue };

export const recordAdminAuditLog = async (input: {
  actorUserId?: string | null;
  action: string;
  targetType: string;
  targetId?: string | number | null;
  before?: JsonValue | null;
  after?: JsonValue | null;
  requestHeaders?: Headers;
}) => {
  const requestHeaders = input.requestHeaders ?? (await headers());
  const fingerprint = getRequestFingerprint(requestHeaders);

  await db.insert(adminAuditLog).values({
    actorUserId: input.actorUserId?.trim() || null,
    action: input.action.trim(),
    targetType: input.targetType.trim(),
    targetId:
      input.targetId === undefined || input.targetId === null
        ? null
        : String(input.targetId),
    beforeJson: input.before ?? null,
    afterJson: input.after ?? null,
    ipHash: fingerprint.ipHash,
    userAgent: fingerprint.userAgent,
  });
};
