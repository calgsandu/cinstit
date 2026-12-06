import type { ProductVariantSelectorGroup } from "@/features/catalog/product-types";

// Importul tine unitatea in numele atributului, intre acolade: „Capacitate
// stocare{GB}". Asa ajungea si pe ecran. O scoatem din eticheta si o lipim de
// valoare, unde inseamna ceva: „Capacitate stocare: 512 GB".
const ATTRIBUTE_UNIT_PATTERN = /\s*\{([^}]+)\}\s*/;

export const splitAttributeUnit = (name: string) => {
  const match = name.match(ATTRIBUTE_UNIT_PATTERN);
  if (!match) return { label: name.trim(), unit: null as string | null };
  return {
    label: name.replace(ATTRIBUTE_UNIT_PATTERN, " ").trim(),
    unit: match[1].trim() || null,
  };
};

export const withUnit = (value: string, unit: string | null) => {
  const trimmed = value.trim();
  if (!unit || !trimmed) return trimmed;
  return trimmed.toLowerCase().endsWith(unit.toLowerCase()) ? trimmed : `${trimmed} ${unit}`;
};

const normalizeHexColor = (value?: string | null) => {
  const input = value?.trim();
  if (!input) return null;
  const withHash = input.startsWith("#") ? input : `#${input}`;
  const valid = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(withHash);
  return valid ? withHash.toUpperCase() : null;
};

export type VariantSelectorRow = {
  variantSlug: string;
  attributeName: string;
  attributeSlug: string;
  attributeType: "text" | "color" | "number" | "boolean";
  attributeIsSelector: boolean;
  valueLabel: string;
  value: string;
};

// O optiune = valoare + eticheta: culorile fara hex propriu primesc acelasi hex
// de rezerva (Menta si Gri sunt ambele #9A9A9A) si altfel s-ar contopi.
// Sursele de import scriu aceeasi valoare diferit („12GB" / „12 GB"): fara
// spatii si majuscule in cheie, altfel RAM-ul identic devenea selector cu doua
// optiuni egale (iPad Pro 11 2025).
const normalizeOption = (text: string) => text.replace(/\s+/g, "").toLowerCase();
const optionKey = (row: VariantSelectorRow) =>
  `${normalizeOption(row.value)}\u0000${normalizeOption(row.valueLabel)}`;

// Memoria vine in ordinea aparitiei in baza (512, 1024, 256 GB): cand toate
// optiunile sunt cantitati, le punem crescator; culorile raman cum sunt.
const UNIT_FACTOR: Record<string, number> = { mb: 1 / 1024, gb: 1, tb: 1024 };
const quantityOf = (text: string) => {
  const match = text.trim().match(/^(\d+(?:[.,]\d+)?)\s*(mb|gb|tb)?\b/i);
  if (!match) return null;
  return Number(match[1].replace(",", ".")) * (UNIT_FACTOR[match[2]?.toLowerCase() ?? "gb"] ?? 1);
};
function sortOptions<T extends { label: string }>(options: T[], type: VariantSelectorRow["attributeType"]) {
  if (type === "color") return options;
  const quantities = options.map((option) => quantityOf(option.label));
  if (quantities.some((quantity) => quantity === null)) return options;
  return options
    .map((option, index) => ({ option, quantity: quantities[index] as number }))
    .sort((a, b) => a.quantity - b.quantity)
    .map(({ option }) => option);
}

export function buildVariantSelectors(
  selectorRows: VariantSelectorRow[],
  currentVariantSlug: string,
): ProductVariantSelectorGroup[] {
  const variantAttributesMap = new Map<string, Map<string, VariantSelectorRow>>();
  const selectorValuesByAttribute = new Map<string, Set<string>>();

  for (const row of selectorRows) {
    const variantBucket = variantAttributesMap.get(row.variantSlug) ?? new Map();
    variantBucket.set(row.attributeSlug, row);
    variantAttributesMap.set(row.variantSlug, variantBucket);

    const valuesBucket =
      selectorValuesByAttribute.get(row.attributeSlug) ?? new Set<string>();
    valuesBucket.add(optionKey(row));
    selectorValuesByAttribute.set(row.attributeSlug, valuesBucket);
  }

  const currentVariantAttributes =
    variantAttributesMap.get(currentVariantSlug) ?? new Map();

  // Doua atribute pot imparti variantele exact la fel — „Culoare" (Albastru /
  // Neagra) si „Nuanta culoare" (Albastru / Negru) — si atunci pagina arata
  // doua selectoare care fac acelasi lucru. Pastram doar primul dintr-un grup
  // redundant, cu atributele de tip `color` puse in fata, ca alegerea ramasa sa
  // fie cea cu pastile colorate. Cel eliminat ramane in tabelul de specificatii.
  // Comparam gruparea variantelor, nu valorile: „Culoare" tine un hex, iar
  // „Nuanta culoare" un cuvant, deci sirurile brute nu s-ar potrivi niciodata.
  // Numerotam valorile in ordinea aparitiei si comparam sablonul rezultat.
  const partitionKey = (attributeSlug: string) => {
    const groupIds = new Map<string, number>();
    return Array.from(variantAttributesMap.keys())
      .sort()
      .map((variantSlug) => {
        const row = variantAttributesMap.get(variantSlug)?.get(attributeSlug);
        const value = row ? optionKey(row) : "";
        if (!groupIds.has(value)) groupIds.set(value, groupIds.size);
        return groupIds.get(value);
      })
      .join(",");
  };

  // Unirea produselor in variante a facut ca orice atribut care difera intre
  // variante sa devina selector — inclusiv „grafica integrata" sau „rezolutia
  // display-ului", care sunt diferente incidentale intre unitati, nu alegeri.
  // Selectoarele vin acum din atributele marcate `este_selector`. Daca niciunul
  // marcat nu difera, cadem inapoi pe vechea regula, ca variantele sa ramana
  // accesibile din pagina, nu doar din cautare.
  const allDiffering = Array.from(selectorValuesByAttribute.entries())
    .map(([attributeSlug, values]) => ({
      attributeSlug,
      values,
      row: selectorRows.find((row) => row.attributeSlug === attributeSlug),
    }))
    .filter((entry): entry is typeof entry & { row: VariantSelectorRow } => {
      if (!entry.row) return false;
      if (entry.row.attributeType === "color") return true;
      return entry.values.size > 1;
    });

  const flagged = allDiffering.filter((entry) => entry.row.attributeIsSelector);
  const candidateAttributes = (flagged.length > 0 ? flagged : allDiffering).sort((a, b) => {
    const aColor = a.row.attributeType === "color" ? 0 : 1;
    const bColor = b.row.attributeType === "color" ? 0 : 1;
    return aColor - bColor;
  });

  const seenPartitions = new Set<string>();
  const selectorAttributes = candidateAttributes
    .filter((entry) => {
      const key = partitionKey(entry.attributeSlug);
      if (seenPartitions.has(key)) return false;
      seenPartitions.add(key);
      return true;
    })
    .map((entry) => entry.row);

  // Selectoarele sunt ierarhice, in ordinea afisarii (culoarea prima): un grup
  // arata doar valorile care exista impreuna cu alegerile din grupurile de
  // deasupra, iar un click nu schimba niciodata o alegere de deasupra. Inainte,
  // Negru + 256 GB inexistent trimitea la Alb 256 GB si culoarea sarea singura.
  const selectorSlugs = selectorAttributes.map((attribute) => attribute.attributeSlug);
  const keyIn = (attributes: Map<string, VariantSelectorRow>, attributeSlug: string) => {
    const row = attributes.get(attributeSlug);
    return row ? optionKey(row) : "";
  };
  const currentValue = (attributeSlug: string) => keyIn(currentVariantAttributes, attributeSlug);
  const valueOf = keyIn;

  const variantSelectors = selectorAttributes.map((attribute, groupIndex) => {
    const { label: attributeLabel, unit: attributeUnit } = splitAttributeUnit(
      attribute.attributeName,
    );
    const optionsMap = new Map<
      string,
      {
        label: string;
        value: string;
        variantSlug: string;
        isCurrent: boolean;
        hex?: string;
      }
    >();

    const distinctOptions = selectorRows.filter(
      (row) => row.attributeSlug === attribute.attributeSlug,
    );

    const parentSlugs = selectorSlugs.slice(0, groupIndex);
    const laterSlugs = selectorSlugs.slice(groupIndex + 1);

    for (const optionRow of distinctOptions) {
      const key = optionKey(optionRow);
      if (optionsMap.has(key)) continue;

      // Variantele cu valoarea asta care pastreaza alegerile de deasupra.
      const candidates = Array.from(variantAttributesMap.entries()).filter(
        ([, attributes]) =>
          valueOf(attributes, attribute.attributeSlug) === key &&
          parentSlugs.every((slug) => valueOf(attributes, slug) === currentValue(slug)),
      );
      // Nu exista cu alegerile de deasupra (ex. 256 GB doar in alb) — ascunsa.
      if (candidates.length === 0) continue;

      // Dintre ele, cea care pastreaza cele mai multe alegeri de dedesubt,
      // cu prioritate pe grupurile afisate mai sus.
      const score = (attributes: Map<string, VariantSelectorRow>) =>
        laterSlugs.reduce(
          (total, slug, index) =>
            total + (valueOf(attributes, slug) === currentValue(slug) ? 2 ** (laterSlugs.length - index) : 0),
          0,
        );
      const bestVariant = candidates.reduce((best, candidate) =>
        score(candidate[1]) > score(best[1]) ? candidate : best,
      );

      // Doar atributele de culoare primesc bulina: „128" / „256" (GB) trec si
      // ele drept hex valid (#128) si memoria aparea cu buline colorate.
      const hex =
        optionRow.attributeType === "color" ? normalizeHexColor(optionRow.value) : null;

      optionsMap.set(key, {
        label: withUnit(optionRow.valueLabel, attributeUnit),
        value: optionRow.value,
        variantSlug: bestVariant[0],
        isCurrent: currentValue(attribute.attributeSlug) === key,
        hex: hex ?? undefined,
      });
    }

    return {
      attributeName: attributeLabel,
      attributeSlug: attribute.attributeSlug,
      valueType: attribute.attributeType,
      options: sortOptions(Array.from(optionsMap.values()), attribute.attributeType),
    };
  });

  return variantSelectors;
}
