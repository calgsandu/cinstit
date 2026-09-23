// Scorul de relevanta al cautarii, scos din `server/search.ts` ca sa poata fi
// testat fara conexiune la baza de date.

// Jumatate din pagina de 24: sub atat, "casti bluetooth" arata 7 produse si
// ascunde castile ale caror titluri nu scriu "bluetooth".
export const MIN_TIER_RESULTS = 12;

export const normalizeText = (value: string) =>
  value
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .trim();

export const tokenizeText = (value: string) =>
  normalizeText(value)
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean);

export const unique = <T,>(items: T[]) => Array.from(new Set(items));

// „iphone 12" trebuie sa prinda „iPhone 12, 128GB", nu „iPhone 17 Pro, 12GB":
// cuvintele din cautare, in ordine, ca vecini, fiecare ca cuvant intreg.
// Tokenii sunt doar litere si cifre (tokenizeText), deci sunt siguri in regex.
export const matchesQueryPhrase = (tokens: string[], text: string) =>
  tokens.length > 1 &&
  new RegExp(
    `(^|[^\\p{L}\\p{N}])${tokens.join("[^\\p{L}\\p{N}]+")}([^\\p{L}\\p{N}]|$)`,
    "u",
  ).test(normalizeText(text));

// Titlurile din catalog incep cu tipul produsului ("Husa Nillkin iPhone 14"),
// deci primul cuvant spune daca produsul E lucrul cautat sau doar un accesoriu
// pentru el. Fara asta, "iphone" scotea 24 de huse inaintea telefonului Apple.
// ponytail: e un reglaj, nu o regula — completeaza lista daca apar tipuri noi.
export const ACCESSORY_HEAD_NOUNS = new Set([
  "husa",
  "huse",
  "sticla",
  "sticle",
  "folie",
  "folii",
  "cablu",
  "cabluri",
  "adaptor",
  "adaptoare",
  "incarcator",
  "incarcatoare",
  "suport",
  "suporturi",
  "curea",
  "curele",
]);

// Inmultim, nu scadem: accesoriile coboara ca grup dar isi pastreaza ordinea
// intre ele si niciun scor pozitiv nu ajunge la zero.
export const ACCESSORY_RANK_FACTOR = 0.4;

const levenshteinDistance = (left: string, right: string) => {
  if (left === right) return 0;
  if (left.length === 0) return right.length;
  if (right.length === 0) return left.length;

  const previous = Array.from({ length: right.length + 1 }, (_, index) => index);
  const current = new Array<number>(right.length + 1).fill(0);

  for (let i = 1; i <= left.length; i += 1) {
    current[0] = i;
    for (let j = 1; j <= right.length; j += 1) {
      const cost = left[i - 1] === right[j - 1] ? 0 : 1;
      current[j] = Math.min(
        current[j - 1] + 1,
        previous[j] + 1,
        previous[j - 1] + cost,
      );
    }
    for (let j = 0; j <= right.length; j += 1) {
      previous[j] = current[j];
    }
  }

  return previous[right.length];
};

const getAllowedDistance = (value: string) => {
  if (value.length <= 4) return 1;
  if (value.length <= 8) return 2;
  return 3;
};

const getTokenMatchScore = (queryToken: string, candidateToken: string) => {
  if (!queryToken || !candidateToken) return 0;
  if (queryToken === candidateToken) return 36;

  // Un token de o litera din catalog ("h" din THERMEX, "o" din "15 O") prindea
  // orice cuvant din cautare care il continea: asa ajungea boilerul in
  // rezultatele pentru "husa iphone 15 pro" cu patru cuvinte "potrivite".
  if (candidateToken.length < 3 || queryToken.length < 2) return 0;

  const sharedPrefixLength = (() => {
    let index = 0;
    while (
      index < queryToken.length &&
      index < candidateToken.length &&
      queryToken[index] === candidateToken[index]
    ) {
      index += 1;
    }
    return index;
  })();

  let score = 0;

  if (candidateToken.startsWith(queryToken) || queryToken.startsWith(candidateToken)) {
    score = Math.max(score, 28);
  } else if (candidateToken.includes(queryToken) || queryToken.includes(candidateToken)) {
    score = Math.max(score, 20);
  }

  if (sharedPrefixLength >= Math.min(3, queryToken.length, candidateToken.length)) {
    score = Math.max(score, 18 + sharedPrefixLength * 2);
  }

  const distance = levenshteinDistance(queryToken, candidateToken);
  const allowedDistance = Math.max(getAllowedDistance(queryToken), getAllowedDistance(candidateToken));

  if (distance <= allowedDistance) {
    score = Math.max(score, 30 - distance * 6);
  }

  return score;
};

export const getFuzzyScore = (
  query: string,
  tokens: string[],
  candidate: {
    title: string;
    productName: string;
    brand: string | null;
    category: string | null;
    subcategory: string | null;
    slug: string;
    sku: string | null;
  },
) => {
  const fields = [
    normalizeText(candidate.title),
    normalizeText(candidate.productName),
    normalizeText(candidate.brand ?? ""),
    normalizeText(candidate.category ?? ""),
    normalizeText(candidate.subcategory ?? ""),
    normalizeText(candidate.slug),
    normalizeText(candidate.sku ?? ""),
  ].filter(Boolean);
  const fieldTokens = unique(
    fields.flatMap((field) => field.split(/[^\p{L}\p{N}]+/u).filter(Boolean)),
  );
  const primary = fields[0] ?? "";
  const secondary = fields[1] ?? "";
  let score = 0;
  let matchedTokens = 0;
  let strongMatches = 0;

  if (primary === query) score += 300;
  if (secondary === query) score += 220;
  if (primary.startsWith(query)) score += 170;
  if (secondary.startsWith(query)) score += 130;
  if (primary.includes(query)) score += 110;
  if (secondary.includes(query)) score += 90;

  for (const token of tokens) {
    let bestTokenScore = 0;

    if (primary.startsWith(token)) score += 45;
    if (secondary.startsWith(token)) score += 32;
    if (primary.includes(token)) score += 24;
    if (secondary.includes(token)) score += 20;
    if (fields.some((field) => field.includes(token))) score += 10;

    for (const fieldToken of fieldTokens) {
      bestTokenScore = Math.max(bestTokenScore, getTokenMatchScore(token, fieldToken));
    }

    if (bestTokenScore >= 18) {
      matchedTokens += 1;
      score += bestTokenScore;
    }

    if (bestTokenScore >= 26) {
      strongMatches += 1;
    }
  }

  const nearestDistance = [primary, secondary]
    .filter((field) => field.length > 0)
    .reduce((best, field) => {
      const distance = levenshteinDistance(query, field.slice(0, query.length + 2));
      return Math.min(best, distance);
    }, Number.POSITIVE_INFINITY);

  if (Number.isFinite(nearestDistance)) {
    if (nearestDistance === 0) score += 60;
    else if (nearestDistance === 1) score += 40;
    else if (nearestDistance === 2) score += 18;
  }

  let cursor = 0;
  for (const character of query) {
    cursor = primary.indexOf(character, cursor);
    if (cursor === -1) break;
    score += 2;
    cursor += 1;
  }

  // Inainte taiam aici tot ce nu prindea 60% din cuvintele cautarii, deci
  // "casti bluetooth" intorcea zero desi aveam casti. Acum lasam scorul sa
  // treaca si sortam gradual dupa `matchedTokens` in apelant.
  const isWeakMatch =
    !primary.includes(query) &&
    !secondary.includes(query) &&
    strongMatches === 0 &&
    score < (tokens.length <= 1 ? 72 : 96);

  if (matchedTokens === 0 || isWeakMatch) {
    return { score: 0, matchedTokens: 0 };
  }

  // Accesoriul coboara sub produsul principal doar cand cautarea nu l-a cerut:
  // "husa iphone" pastreaza husele in fata, "iphone" scoate telefonul primul.
  // "pentru" prinde accesoriile care nu incep cu tipul lor: "Gamepad Razer
  // Kishi V2 pentru iPhone", "Etteri Silicone Mag case pentru iPhone 16".
  const headNoun = primary.split(" ")[0] ?? "";
  const isUnaskedAccessory =
    (ACCESSORY_HEAD_NOUNS.has(headNoun) || primary.includes(" pentru ")) &&
    !tokens.some((token) => ACCESSORY_HEAD_NOUNS.has(token));

  return {
    score: isUnaskedAccessory ? score * ACCESSORY_RANK_FACTOR : score,
    matchedTokens,
  };
};

// Sortare graduala: pastram treapta care prinde cele mai multe cuvinte din
// cautare si coboram o treapta doar cat sa umplem un ecran de rezultate.
// Fara asta "husa iphone 15 pro" scotea boilere, fiindca prindeau "15" si "pro".
export const applyRelevanceTiers = <T extends { score: number; matchedTokens: number }>(
  items: T[],
) => {
  const scored = items
    .filter((item) => item.score > 0)
    .sort(
      (left, right) =>
        right.matchedTokens - left.matchedTokens || right.score - left.score,
    );

  if (scored.length === 0) return scored;

  // Coboram exact o treapta, nu mai mult: pe un catalog mic o cautare din patru
  // cuvinte ar ajunge altfel sa accepte si produsele prinse de un singur cuvant.
  const best = scored[0].matchedTokens;
  const bestTierCount = scored.filter((item) => item.matchedTokens === best).length;
  const cutoff = bestTierCount >= MIN_TIER_RESULTS ? best : Math.max(1, best - 1);

  return scored.filter((item) => item.matchedTokens >= cutoff);
};
