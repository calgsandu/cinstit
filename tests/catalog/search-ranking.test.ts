import test from "node:test";
import assert from "node:assert/strict";
import {
  matchesQueryPhrase,
  applyRelevanceTiers,
  getFuzzyScore,
  normalizeText,
  tokenizeText,
  unique,
} from "@/features/catalog/search-ranking";

type Candidate = {
  title: string;
  productName: string;
  brand: string | null;
  category: string | null;
  subcategory: string | null;
  slug: string;
  sku: string | null;
};

const phoneCase = (model: string): Candidate => ({
  title: `Husă Spigen ${model}, Liquid Air, Negru mat`,
  productName: `Husă Spigen ${model}`,
  brand: "Spigen",
  category: "Smartphone-uri și Gadget-uri",
  subcategory: "Huse pentru telefoane",
  slug: normalizeText(`husa-spigen-${model}-liquid-air`).replace(/\s+/g, "-"),
  sku: null,
});

const boiler: Candidate = {
  title: "Boiler Electric THERMEX H 15 O (pro), 15L, Alb | Argint",
  productName: "Boiler Electric THERMEX H 15 O (pro)",
  brand: "THERMEX",
  category: "Electrocasnice",
  subcategory: "Boilere electrice",
  slug: "boiler-electric-thermex-h-15-o-pro-15l",
  sku: null,
};

const headphones: Candidate = {
  title: "Căști Cellularline Akros Light, Violet",
  productName: "Căști Cellularline Akros Light",
  brand: "Cellularline",
  category: "Smartphone-uri și Gadget-uri",
  subcategory: "Căști",
  slug: "casti-cellularline-akros-light-violet",
  sku: null,
};

const rank = (rawQuery: string, candidates: Candidate[]) => {
  const query = normalizeText(rawQuery);
  const tokens = unique(tokenizeText(query)).slice(0, 5);
  return applyRelevanceTiers(
    candidates.map((candidate) => ({
      title: candidate.title,
      ...getFuzzyScore(query, tokens, candidate),
    })),
  );
};

test("treapta de sus elimina produsele prinse doar de cuvinte generice", () => {
  const ranked = rank("husa iphone 15 pro", [
    boiler,
    phoneCase("iPhone 15 Pro"),
    phoneCase("iPhone 15 Plus"),
    phoneCase("Samsung Galaxy S24"),
  ]);

  assert.equal(ranked[0].title.includes("iPhone 15 Pro"), true);
  assert.equal(
    ranked.some((item) => item.title.includes("Boiler")),
    false,
    "boilerul prindea doar 15 si pro, nu are ce cauta in rezultate",
  );
});

test("un cuvant fara nicio potrivire nu mai goleste rezultatele", () => {
  const ranked = rank("casti bluetooth", [headphones, boiler]);

  assert.equal(ranked.length >= 1, true);
  assert.equal(ranked[0].title.startsWith("Căști"), true);
});

test("coboara o treapta cand cea de sus e prea subtire", () => {
  const ranked = rank("husa iphone", [
    phoneCase("iPhone 15 Pro"),
    phoneCase("Samsung Galaxy S24"),
  ]);

  // Treapta completa are un singur produs, deci lasam si husa Samsung sa apara.
  assert.equal(ranked.length, 2);
  assert.equal(ranked[0].title.includes("iPhone"), true);
});

test("cautarea pe un singur cuvant ramane stricta", () => {
  const ranked = rank("iphone", [phoneCase("iPhone 15 Pro"), boiler]);

  assert.equal(ranked.length, 1);
  assert.equal(ranked[0].title.includes("iPhone"), true);
});

const phone: Candidate = {
  title: "Smartphone Apple iPhone 17 Pro, 12GB/1024GB, Deep Blue",
  productName: "Smartphone Apple iPhone 17 Pro",
  brand: "Apple",
  category: "Smartphone-uri și Gadget-uri",
  subcategory: "Smartphone",
  slug: "smartphone-apple-iphone-17-pro-deep-blue",
  sku: null,
};

test("produsul principal trece inaintea accesoriilor lui", () => {
  const ranked = rank("iphone", [phoneCase("iPhone 15 Pro"), phone]);

  assert.equal(ranked[0].title.startsWith("Smartphone"), true);
  assert.equal(ranked.length, 2, "husa ramane in rezultate, doar coboara");
});

test("cand cautarea cere accesoriul, accesoriul ramane primul", () => {
  const ranked = rank("husa iphone", [phone, phoneCase("iPhone 15 Pro")]);

  assert.equal(ranked[0].title.startsWith("Husă"), true);
});

test("accesoriul cu \"pentru\" in titlu coboara si el sub telefon", () => {
  const gamepad = {
    ...phone,
    title: "Gamepad Razer Kishi V2 pentru iPhone, Negru",
    productName: "Gamepad Razer Kishi V2 pentru iPhone",
  };
  const ranked = rank("iphone", [gamepad, phone]);

  assert.equal(ranked[0].title.startsWith("Smartphone"), true);
});

test("fraza exacta prinde modelul, nu memoria cu acelasi numar", () => {
  const tokens = ["iphone", "12"];
  assert.equal(matchesQueryPhrase(tokens, "Smartphone Apple iPhone 12, 128GB/4GB, Negru"), true);
  assert.equal(matchesQueryPhrase(tokens, "Husă Apple iPhone 12 mini, Roz"), true);
  assert.equal(matchesQueryPhrase(tokens, "Smartphone Apple iPhone 17 Pro, 12GB/256GB"), false);
  assert.equal(matchesQueryPhrase(tokens, "Smartphone Apple iPhone 120"), false);
  assert.equal(matchesQueryPhrase(["iphone"], "iPhone 12"), false);
});
