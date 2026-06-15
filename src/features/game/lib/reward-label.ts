export type GameRewardType = "discount_procent" | "discount_fix" | "produs";

export type RewardDescriptor = {
  tipPremiu: GameRewardType;
  aplicaPe?: "toate" | "produse";
  valoare: string | null;
  produse?: { name: string }[];
};

function targetLabel(reward: RewardDescriptor): string {
  if (reward.aplicaPe !== "produse") return "toate produsele";
  const names = reward.produse ?? [];
  if (names.length === 0) return "produse alese";
  if (names.length === 1) return names[0].name;
  return `${names.length} produse`;
}

// Eticheta lizibila a unui premiu (RO). Pura — folosita si pe client, si in email.
export function describeReward(reward: RewardDescriptor): string {
  const target = targetLabel(reward);
  if (reward.tipPremiu === "discount_procent") {
    return `${Number(reward.valoare)}% reducere la ${target}`;
  }
  if (reward.tipPremiu === "discount_fix") {
    return `${Number(reward.valoare)} MDL reducere la ${target}`;
  }
  const names = reward.produse ?? [];
  return names.length > 0
    ? `Gratuit: ${names.map((p) => p.name).join(", ")}`
    : "Produs gratuit";
}

export type GameRewardStatus = "activ" | "folosit" | "expirat";

// Status efectiv pentru afisare: un cod inca "activ" dar trecut de expirare
// se arata ca expirat.
export function effectiveRewardStatus(
  status: GameRewardStatus,
  expiraLa: string,
): GameRewardStatus {
  if (status === "activ" && new Date(expiraLa).getTime() < Date.now()) {
    return "expirat";
  }
  return status;
}
