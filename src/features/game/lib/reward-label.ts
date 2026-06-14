export type GameRewardType = "discount_procent" | "discount_fix" | "produs";

export type RewardDescriptor = {
  tipPremiu: GameRewardType;
  valoare: string | null;
  productName?: string | null;
};

// Eticheta lizibila a unui premiu (RO). Pura — folosita si pe client, si in email.
export function describeReward(reward: RewardDescriptor): string {
  if (reward.tipPremiu === "discount_procent") {
    return `${Number(reward.valoare)}% reducere`;
  }
  if (reward.tipPremiu === "discount_fix") {
    return `${Number(reward.valoare)} MDL reducere`;
  }
  return reward.productName
    ? `Produs gratuit: ${reward.productName}`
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
