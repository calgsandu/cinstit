export const ACCOUNT_SECTION_VALUES = [
  "profile",
  "orders",
  "addresses",
  "rewards",
] as const;

export type AccountSection = (typeof ACCOUNT_SECTION_VALUES)[number];

export const DEFAULT_ACCOUNT_SECTION: AccountSection = "profile";

export const parseAccountSection = (value?: string | null): AccountSection => {
  if (!value) {
    return DEFAULT_ACCOUNT_SECTION;
  }

  return ACCOUNT_SECTION_VALUES.includes(value as AccountSection)
    ? (value as AccountSection)
    : DEFAULT_ACCOUNT_SECTION;
};
