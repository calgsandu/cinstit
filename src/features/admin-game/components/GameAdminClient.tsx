"use client";

import { useState } from "react";
import {
  CircleDot,
  Gamepad2,
  Gift,
  Pencil,
  Plus,
  Settings2,
  Trash2,
  Trophy,
  X,
} from "lucide-react";
import { toast } from "react-toastify";
import {
  AdminFormField,
  AdminPageHeader,
  adminGhostButtonClass,
  adminInputClass,
  adminPrimaryButtonClass,
  adminSecondaryButtonClass,
} from "@/components/admin/admin-ui";
import { AdminGrid, AdminPanel } from "@/components/admin/AdminShell";
import { SummaryCard } from "@/components/admin/SummaryCard";
import {
  adminRaisedSurfaceClass,
  adminSurfaceClass,
} from "@/components/admin/admin-theme";
import { cn } from "@/lib/utils";
import type {
  GameAdminSnapshot,
  GameRule,
  TipPremiuJoc,
} from "@/features/admin-game/types";
import {
  deleteGameRuleAction,
  expireGameRewardAction,
  saveGameRuleAction,
  updateGameSettingsAction,
} from "@/features/admin-game/actions";
import { GameProductPicker } from "@/features/admin-game/components/GameProductPicker";

const TIP_LABELS: Record<TipPremiuJoc, string> = {
  discount_procent: "Discount %",
  discount_fix: "Discount fix (MDL)",
  produs: "Produs gratuit",
};

type RuleProduct = { variantId: number; name: string };

type RuleFormState = {
  id?: number;
  scorMinim: string;
  tipPremiu: TipPremiuJoc;
  aplicaPe: "toate" | "produse";
  valoare: string;
  produse: RuleProduct[];
  valabilitateZile: string;
  esteActiva: boolean;
};

const emptyForm: RuleFormState = {
  scorMinim: "",
  tipPremiu: "discount_procent",
  aplicaPe: "toate",
  valoare: "",
  produse: [],
  valabilitateZile: "7",
  esteActiva: true,
};

function ruleToForm(rule: GameRule): RuleFormState {
  return {
    id: rule.id,
    scorMinim: String(rule.scorMinim),
    tipPremiu: rule.tipPremiu,
    aplicaPe: rule.aplicaPe,
    valoare: rule.valoare ?? "",
    produse: rule.produse,
    valabilitateZile: String(rule.valabilitateZile),
    esteActiva: rule.esteActiva,
  };
}

function scopeLabel(rule: GameRule): string {
  if (rule.aplicaPe === "toate") return "toate produsele";
  if (rule.produse.length === 0) return "produse";
  if (rule.produse.length === 1) return rule.produse[0].name;
  return `${rule.produse.length} produse`;
}

function describeRule(rule: GameRule): string {
  const target = scopeLabel(rule);
  if (rule.tipPremiu === "discount_procent")
    return `${Number(rule.valoare)}% la ${target}`;
  if (rule.tipPremiu === "discount_fix")
    return `${Number(rule.valoare)} MDL la ${target}`;
  return `Gratuit: ${target}`;
}

function StatusBadge({
  active,
  activeLabel,
  inactiveLabel,
}: {
  active: boolean;
  activeLabel: string;
  inactiveLabel: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex rounded-full px-3 py-1 text-xs font-bold",
        active
          ? "bg-[#e0f6e8] text-[#0f6b34]"
          : "bg-[#f0ece7] text-cinstit-browndeschis/72",
      )}
    >
      {active ? activeLabel : inactiveLabel}
    </span>
  );
}

export function GameAdminClient({ initial }: { initial: GameAdminSnapshot }) {
  const [snapshot, setSnapshot] = useState(initial);
  const [form, setForm] = useState<RuleFormState | null>(null);
  const [busy, setBusy] = useState(false);
  const [settingsDraft, setSettingsDraft] = useState(initial.settings);

  const runAction = async (task: () => Promise<GameAdminSnapshot>) => {
    setBusy(true);
    try {
      const next = await task();
      setSnapshot(next);
      setSettingsDraft(next.settings);
      return true;
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Acțiunea a eșuat.",
      );
      return false;
    } finally {
      setBusy(false);
    }
  };

  const submitRule = async () => {
    if (!form) return;
    // Produs gratuit cere mereu produse anume.
    const aplicaPe = form.tipPremiu === "produs" ? "produse" : form.aplicaPe;
    const ok = await runAction(() =>
      saveGameRuleAction({
        id: form.id,
        scorMinim: Number(form.scorMinim),
        tipPremiu: form.tipPremiu,
        aplicaPe,
        valoare: form.tipPremiu === "produs" ? null : Number(form.valoare),
        variantIds:
          aplicaPe === "produse" ? form.produse.map((p) => p.variantId) : [],
        valabilitateZile: Number(form.valabilitateZile),
        esteActiva: form.esteActiva,
      }),
    );
    if (ok) {
      toast.success(form.id ? "Regulă actualizată." : "Regulă creată.");
      setForm(null);
    }
  };

  const activeRules = snapshot.rules.filter((rule) => rule.esteActiva).length;
  const activeRewards = snapshot.rewards.filter(
    (reward) => reward.status === "activ",
  ).length;

  return (
    <AdminGrid>
      <AdminPanel className="overflow-hidden p-4 md:p-8">
        <AdminPageHeader
          title="Flappy Cinstit"
          description="Configurează premiile, limitele și codurile revendicate din joc."
          actions={
            <button
              type="button"
              className={adminPrimaryButtonClass}
              onClick={() => setForm({ ...emptyForm })}
              disabled={busy}
            >
              <Plus className="h-4 w-4" /> Regulă nouă
            </button>
          }
        />

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <SummaryCard
            icon={<Gamepad2 className="h-5 w-5" />}
            title="Joc pe site"
            value={snapshot.settings.jocActiv ? "Activ" : "Oprit"}
            subtitle="Vizibil pentru clienți"
          />
          <SummaryCard
            icon={<Trophy className="h-5 w-5" />}
            title="Reguli active"
            value={activeRules.toString()}
            subtitle={`${snapshot.rules.length} ${
              snapshot.rules.length === 1
                ? "regulă configurată"
                : "reguli configurate"
            }`}
          />
          <SummaryCard
            icon={<Gift className="h-5 w-5" />}
            title="Coduri active"
            value={activeRewards.toString()}
            subtitle={`${snapshot.rewards.length} ${
              snapshot.rewards.length === 1
                ? "premiu revendicat"
                : "premii revendicate"
            }`}
          />
          <SummaryCard
            icon={<CircleDot className="h-5 w-5" />}
            title="Limită zilnică"
            value={snapshot.settings.jocPremiiPeZi.toString()}
            subtitle="premii per cont"
          />
        </div>

        <section className={cn(adminSurfaceClass, "mt-6 p-4 md:p-6")}>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-cinstit-browndeschis/58">
                Recompense
              </p>
              <h2 className="mt-1 text-2xl font-semibold text-cinstit-brown">
                Reguli de premiere
              </h2>
              <p className="mt-1 text-sm leading-6 text-cinstit-browndeschis/72">
                Definește scorul necesar și premiul oferit jucătorului.
              </p>
            </div>
          </div>

          {form ? (
            <div
              className={cn(
                adminRaisedSurfaceClass,
                "mt-5 grid gap-4 rounded-[1.5rem] bg-white p-4 sm:grid-cols-2 lg:grid-cols-3 md:p-5",
              )}
            >
              <AdminFormField label="Scor minim" htmlFor="rule-scor" required>
                <input
                  id="rule-scor"
                  type="number"
                  min={1}
                  className={adminInputClass}
                  value={form.scorMinim}
                  onChange={(e) =>
                    setForm({ ...form, scorMinim: e.target.value })
                  }
                />
              </AdminFormField>
              <AdminFormField label="Tip premiu" htmlFor="rule-tip" required>
                <select
                  id="rule-tip"
                  className={adminInputClass}
                  value={form.tipPremiu}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      tipPremiu: e.target.value as TipPremiuJoc,
                    })
                  }
                >
                  {Object.entries(TIP_LABELS).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
              </AdminFormField>
              {form.tipPremiu !== "produs" ? (
                <AdminFormField
                  label={
                    form.tipPremiu === "discount_procent"
                      ? "Procent reducere"
                      : "Valoare (MDL)"
                  }
                  htmlFor="rule-valoare"
                  required
                >
                  <input
                    id="rule-valoare"
                    type="number"
                    min={1}
                    className={adminInputClass}
                    value={form.valoare}
                    onChange={(e) =>
                      setForm({ ...form, valoare: e.target.value })
                    }
                  />
                </AdminFormField>
              ) : null}

              {form.tipPremiu !== "produs" ? (
                <AdminFormField
                  label="Se aplică pe"
                  htmlFor="rule-scope"
                  required
                >
                  <select
                    id="rule-scope"
                    className={adminInputClass}
                    value={form.aplicaPe}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        aplicaPe: e.target.value as "toate" | "produse",
                      })
                    }
                  >
                    <option value="toate">Toate produsele</option>
                    <option value="produse">Produse anume</option>
                  </select>
                </AdminFormField>
              ) : null}

              {form.tipPremiu === "produs" || form.aplicaPe === "produse" ? (
                <AdminFormField
                  label={
                    form.tipPremiu === "produs"
                      ? "Produse oferite gratuit"
                      : "Produse vizate"
                  }
                  htmlFor="rule-produse"
                  required
                  hint="Caută după nume sau SKU și adaugă unul sau mai multe produse."
                  className="sm:col-span-2 lg:col-span-3"
                >
                  <div className="space-y-2">
                    {form.produse.length > 0 ? (
                      <div className="flex flex-wrap gap-2">
                        {form.produse.map((p) => (
                          <span
                            key={p.variantId}
                            className="inline-flex items-center gap-1.5 rounded-full border border-cinstit-brown/15 bg-cinstit-secondary/60 px-3 py-1 text-xs font-semibold text-cinstit-brown"
                          >
                            <span className="max-w-[16rem] truncate">{p.name}</span>
                            <button
                              type="button"
                              onClick={() =>
                                setForm({
                                  ...form,
                                  produse: form.produse.filter(
                                    (x) => x.variantId !== p.variantId,
                                  ),
                                })
                              }
                              className="text-cinstit-brown/60 hover:text-cinstit-red"
                              aria-label={`Elimină ${p.name}`}
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                          </span>
                        ))}
                      </div>
                    ) : null}
                    <GameProductPicker
                      excludeIds={form.produse.map((p) => p.variantId)}
                      onPick={(option) =>
                        setForm({
                          ...form,
                          produse: form.produse.some(
                            (x) => x.variantId === option.variantId,
                          )
                            ? form.produse
                            : [...form.produse, option],
                        })
                      }
                    />
                  </div>
                </AdminFormField>
              ) : null}
              <AdminFormField
                label="Valabilitate cod (zile)"
                htmlFor="rule-valabilitate"
                required
              >
                <input
                  id="rule-valabilitate"
                  type="number"
                  min={1}
                  max={365}
                  className={adminInputClass}
                  value={form.valabilitateZile}
                  onChange={(e) =>
                    setForm({ ...form, valabilitateZile: e.target.value })
                  }
                />
              </AdminFormField>
              <AdminFormField label="Status regulă" htmlFor="rule-activa">
                <div className="mt-2 flex min-h-12 items-center gap-3 rounded-[1.15rem] border border-cinstit-brown/12 bg-white px-4">
                  <input
                    id="rule-activa"
                    type="checkbox"
                    className="h-5 w-5 accent-cinstit-brown"
                    checked={form.esteActiva}
                    onChange={(e) =>
                      setForm({ ...form, esteActiva: e.target.checked })
                    }
                  />
                  <span className="text-sm font-semibold text-cinstit-brown">
                    Regula este activă
                  </span>
                </div>
              </AdminFormField>
              <div className="flex items-end gap-2">
                <button
                  type="button"
                  className={adminPrimaryButtonClass}
                  onClick={() => void submitRule()}
                  disabled={busy}
                >
                  {form.id ? "Salvează" : "Creează"}
                </button>
                <button
                  type="button"
                  className={adminGhostButtonClass}
                  onClick={() => setForm(null)}
                  disabled={busy}
                >
                  Renunță
                </button>
              </div>
            </div>
          ) : null}

          <div className="mt-5 overflow-x-auto">
            <table className="w-full min-w-[42rem] text-left text-sm">
              <thead>
                <tr className="border-b border-cinstit-brown/10 text-xs font-bold uppercase tracking-[0.14em] text-cinstit-browndeschis/62">
                  <th className="px-3 py-3">Prag</th>
                  <th className="px-3 py-3">Premiu</th>
                  <th className="px-3 py-3">Valabilitate</th>
                  <th className="px-3 py-3">Status</th>
                  <th className="px-3 py-3 text-right">Acțiuni</th>
                </tr>
              </thead>
              <tbody>
                {snapshot.rules.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-3 py-8 text-center text-sm text-cinstit-browndeschis/70">
                      Nicio regulă configurată. Creează prima regulă de premiere.
                    </td>
                  </tr>
                ) : (
                  snapshot.rules.map((rule) => (
                    <tr key={rule.id} className="border-b border-cinstit-brown/6 last:border-0">
                      <td className="px-3 py-4 font-semibold text-cinstit-brown">
                        De la {rule.scorMinim} puncte
                      </td>
                      <td className="px-3 py-4 text-cinstit-browndeschis">
                        <span className="font-semibold text-cinstit-brown">
                          {TIP_LABELS[rule.tipPremiu]}
                        </span>
                        <span className="mx-2 text-cinstit-brown/30">·</span>
                        {describeRule(rule)}
                      </td>
                      <td className="px-3 py-4 text-cinstit-browndeschis">
                        {rule.valabilitateZile} zile
                      </td>
                      <td className="px-3 py-4">
                        <StatusBadge
                          active={rule.esteActiva}
                          activeLabel="Activă"
                          inactiveLabel="Inactivă"
                        />
                      </td>
                      <td className="px-3 py-4">
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            className={adminSecondaryButtonClass}
                            onClick={() => setForm(ruleToForm(rule))}
                            disabled={busy}
                            aria-label={`Editează regula ${rule.scorMinim}`}
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            className={adminGhostButtonClass}
                            onClick={() =>
                              void runAction(() =>
                                deleteGameRuleAction({ id: rule.id }),
                              ).then(
                                (ok) => ok && toast.success("Regulă ștearsă."),
                              )
                            }
                            disabled={busy}
                            aria-label={`Șterge regula ${rule.scorMinim}`}
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>

        <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(18rem,0.72fr)_minmax(0,1.28fr)]">
          <section className={cn(adminSurfaceClass, "p-4 md:p-6")}>
            <div className="flex items-start gap-3">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-cinstit-main/55 text-cinstit-brown">
                <Settings2 className="h-5 w-5" />
              </span>
              <div>
                <h2 className="text-2xl font-semibold text-cinstit-brown">
                  Setări joc
                </h2>
                <p className="mt-1 text-sm leading-6 text-cinstit-browndeschis/72">
                  Controlează disponibilitatea jocului și limita premiilor.
                </p>
              </div>
            </div>

            <div className="mt-5 space-y-4">
              <label className="flex items-center justify-between gap-4 rounded-[1.25rem] border border-cinstit-brown/10 bg-white px-4 py-3">
                <span>
                  <span className="block text-sm font-semibold text-cinstit-brown">
                    Joc activ pe site
                  </span>
                  <span className="mt-0.5 block text-xs text-cinstit-browndeschis/65">
                    Afișează jocul și teaserul pe homepage
                  </span>
                </span>
                <input
                  id="settings-activ"
                  type="checkbox"
                  className="h-5 w-5 accent-cinstit-brown"
                  checked={settingsDraft.jocActiv}
                  onChange={(e) =>
                    setSettingsDraft({
                      ...settingsDraft,
                      jocActiv: e.target.checked,
                    })
                  }
                />
              </label>
              <AdminFormField
                label="Premii pe zi / cont"
                htmlFor="settings-limita"
                hint="Limita maximă de coduri revendicate într-o perioadă de 24 de ore."
              >
                <input
                  id="settings-limita"
                  type="number"
                  min={1}
                  max={20}
                  className={adminInputClass}
                  value={settingsDraft.jocPremiiPeZi}
                  onChange={(e) =>
                    setSettingsDraft({
                      ...settingsDraft,
                      jocPremiiPeZi: Number(e.target.value) || 1,
                    })
                  }
                />
              </AdminFormField>
              <button
                type="button"
                className={cn(adminPrimaryButtonClass, "w-full")}
                onClick={() =>
                  void runAction(() =>
                    updateGameSettingsAction(settingsDraft),
                  ).then((ok) => ok && toast.success("Setări salvate."))
                }
                disabled={busy}
              >
                Salvează setările
              </button>
            </div>
          </section>

          <section className={cn(adminSurfaceClass, "min-w-0 p-4 md:p-6")}>
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-cinstit-browndeschis/58">
                Istoric
              </p>
              <h2 className="mt-1 text-2xl font-semibold text-cinstit-brown">
                Premii revendicate
              </h2>
              <p className="mt-1 text-sm leading-6 text-cinstit-browndeschis/72">
                Codurile generate, statusul lor și comenzile asociate.
              </p>
            </div>

            <div className="mt-5 overflow-x-auto">
              <table className="w-full min-w-[48rem] text-left text-sm">
                <thead>
                  <tr className="border-b border-cinstit-brown/10 text-xs font-bold uppercase tracking-[0.14em] text-cinstit-browndeschis/62">
                    <th className="px-3 py-3">Cod</th>
                    <th className="px-3 py-3">Scor</th>
                    <th className="px-3 py-3">Premiu</th>
                    <th className="px-3 py-3">Status</th>
                    <th className="px-3 py-3">Expiră</th>
                    <th className="px-3 py-3">Comandă</th>
                    <th className="px-3 py-3 text-right">Acțiuni</th>
                  </tr>
                </thead>
                <tbody>
                  {snapshot.rewards.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="px-3 py-8 text-center text-sm text-cinstit-browndeschis/70">
                        Niciun premiu revendicat încă.
                      </td>
                    </tr>
                  ) : (
                    snapshot.rewards.map((reward) => (
                      <tr key={reward.id} className="border-b border-cinstit-brown/6 last:border-0">
                        <td className="px-3 py-4 font-mono font-semibold text-cinstit-brown">
                          {reward.cod}
                        </td>
                        <td className="px-3 py-4 text-cinstit-browndeschis">
                          {reward.scor ?? "—"}
                        </td>
                        <td className="px-3 py-4 text-cinstit-browndeschis">
                          {TIP_LABELS[reward.tipPremiu]}
                          {reward.valoare ? ` · ${Number(reward.valoare)}` : ""}
                        </td>
                        <td className="px-3 py-4">
                          <StatusBadge
                            active={reward.status === "activ"}
                            activeLabel="Activ"
                            inactiveLabel={
                              reward.status === "folosit" ? "Folosit" : "Expirat"
                            }
                          />
                        </td>
                        <td className="px-3 py-4 text-cinstit-browndeschis">
                          {new Date(reward.expiraLa).toLocaleDateString("ro-RO")}
                        </td>
                        <td className="px-3 py-4 text-cinstit-browndeschis">
                          {reward.comandaId ? `#${reward.comandaId}` : "—"}
                        </td>
                        <td className="px-3 py-4 text-right">
                          {reward.status === "activ" ? (
                            <button
                              type="button"
                              className={adminGhostButtonClass}
                              onClick={() =>
                                void runAction(() =>
                                  expireGameRewardAction({ id: reward.id }),
                                ).then(
                                  (ok) =>
                                    ok && toast.success("Cod expirat manual."),
                                )
                              }
                              disabled={busy}
                            >
                              Expiră codul
                            </button>
                          ) : (
                            <span className="text-xs text-cinstit-browndeschis/52">
                              Fără acțiuni
                            </span>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      </AdminPanel>
    </AdminGrid>
  );
}
