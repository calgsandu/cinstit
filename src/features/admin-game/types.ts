export type TipPremiuJoc = "discount_procent" | "discount_fix" | "produs";

export type GameProductOption = {
  variantId: number;
  name: string;
  sku: string | null;
  price: string | null;
};

export type GameRule = {
  id: number;
  scorMinim: number;
  tipPremiu: TipPremiuJoc;
  valoare: string | null;
  variantaProdusId: number | null;
  variantaNume: string | null;
  valabilitateZile: number;
  esteActiva: boolean;
};

export type GameRewardRow = {
  id: number;
  cod: string;
  status: "activ" | "folosit" | "expirat";
  userId: string;
  scor: number | null;
  tipPremiu: TipPremiuJoc;
  valoare: string | null;
  expiraLa: string;
  comandaId: number | null;
  createdAt: string;
};

export type GameSettings = {
  jocActiv: boolean;
  jocPremiiPeZi: number;
};

export type GameAdminSnapshot = {
  rules: GameRule[];
  rewards: GameRewardRow[];
  settings: GameSettings;
};
