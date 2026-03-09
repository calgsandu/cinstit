const prohibitedCatalogRules = [
  {
    pattern: /\b(loteri|pariuri|betting|casino|cazinou|slot|poker|gambling)\b/i,
    message: "jocuri de noroc, pariuri sau loterie",
  },
  {
    pattern: /\b(tigari|țigări|trabuc|tutun|nicotina|nicotină|vape|e-?cig)\b/i,
    message: "produse din tutun sau nicotina",
  },
  {
    pattern: /\b(drog|cannabis|marijuana|cocain|opioid|substante? interzise?)\b/i,
    message: "droguri sau substante interzise",
  },
  {
    pattern: /\b(escort|matrimonial|adult|porno|pornografic)\b/i,
    message: "servicii adult sau materiale pornografice",
  },
];

export const assertProductCatalogCompliance = (values: Array<string | null | undefined>) => {
  const haystack = values
    .map((value) => value?.trim())
    .filter(Boolean)
    .join(" ");

  if (!haystack) {
    return;
  }

  const matchedRule = prohibitedCatalogRules.find((rule) => rule.pattern.test(haystack));
  if (!matchedRule) {
    return;
  }

  throw new Error(
    `Produsul sau serviciul pare incompatibil cu regulile MAIB pentru plata online: ${matchedRule.message}.`,
  );
};
