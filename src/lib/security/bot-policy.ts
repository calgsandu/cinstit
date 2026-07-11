const BLOCKED_CRAWLER_TOKENS = ["ahrefsbot", "semrushbot"] as const;

export const isBlockedCrawlerUserAgent = (userAgent: string | null) => {
  const normalized = userAgent?.toLowerCase() ?? "";
  return BLOCKED_CRAWLER_TOKENS.some((token) => normalized.includes(token));
};
