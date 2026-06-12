"use client";

import { useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "react-toastify";
import {
  AdminFormField,
  AdminPageHeader,
  adminGhostButtonClass,
  adminInputClass,
  adminPrimaryButtonClass,
  adminSecondaryButtonClass,
} from "@/components/admin/admin-ui";
import { AdminPanel } from "@/components/admin/AdminShell";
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

const TIP_LABELS: Record<TipPremiuJoc, string> = {
  discount_procent: "Discount %",
  discount_fix: "Discount fix (MDL)",
  produs: "Produs gratuit",
};

type RuleFormState = {
  id?: number;
  scorMinim: string;
  tipPremiu: TipPremiuJoc;
  valoare: string;
  variantaProdusId: string;
  valabilitateZile: string;
  esteActiva: boolean;
};

const emptyForm: RuleFormState = {
  scorMinim: "",
  tipPremiu: "discount_procent",
  valoare: "",
  variantaProdusId: "",
  valabilitateZile: "7",
  esteActiva: true,
};

function ruleToForm(rule: GameRule): RuleFormState {
  return {
    id: rule.id,
    scorMinim: String(rule.scorMinim),
    tipPremiu: rule.tipPremiu,
    valoare: rule.valoare ?? "",
    variantaProdusId:
      rule.variantaProdusId !== null ? String(rule.variantaProdusId) : "",
    valabilitateZile: String(rule.valabilitateZile),
    esteActiva: rule.esteActiva,
  };
}

function describeRule(rule: GameRule): string {
  if (rule.tipPremiu === "discount_procent") return `${Number(rule.valoare)}%`;
  if (rule.tipPremiu === "discount_fix") return `${Number(rule.valoare)} MDL`;
  return rule.variantaNume ?? `Varianta #${rule.variantaProdusId}`;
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
    const ok = await runAction(() =>
      saveGameRuleAction({
        id: form.id,
        scorMinim: Number(form.scorMinim),
        tipPremiu: form.tipPremiu,
        valoare: form.tipPremiu === "produs" ? null : Number(form.valoare),
        variantaProdusId:
          form.tipPremiu === "produs" ? Number(form.variantaProdusId) : null,
        valabilitateZile: Number(form.valabilitateZile),
        esteActiva: form.esteActiva,
      }),
    );
    if (ok) {
      toast.success(form.id ? "Regulă actualizată." : "Regulă creată.");
      setForm(null);
    }
  };

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Joc — Joacă și câștigă"
        description="Reguli de premiere, premii revendicate și setările jocului."
      />

      <AdminPanel>
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-lg font-semibold">Reguli de premiere</h2>
          <button
            type="button"
            className={adminPrimaryButtonClass}
            onClick={() => setForm({ ...emptyForm })}
            disabled={busy}
          >
            <Plus className="h-4 w-4" /> Regulă nouă
          </button>
        </div>

        {form ? (
          <div className="mt-4 grid gap-4 rounded-xl border border-black/10 p-4 sm:grid-cols-2 lg:grid-cols-3">
            <AdminFormField label="Scor minim" htmlFor="rule-scor" required>
              <input
                id="rule-scor"
                type="number"
                min={1}
                className={adminInputClass}
                value={form.scorMinim}
                onChange={(e) => setForm({ ...form, scorMinim: e.target.value })}
              />
            </AdminFormField>
            <AdminFormField label="Tip premiu" htmlFor="rule-tip" required>
              <select
                id="rule-tip"
                className={adminInputClass}
                value={form.tipPremiu}
                onChange={(e) =>
                  setForm({ ...form, tipPremiu: e.target.value as TipPremiuJoc })
                }
              >
                {Object.entries(TIP_LABELS).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </AdminFormField>
            {form.tipPremiu === "produs" ? (
              <AdminFormField
                label="ID variantă produs"
                htmlFor="rule-varianta"
                required
                hint="ID-ul variantei din Dashboard > Produse."
              >
                <input
                  id="rule-varianta"
                  type="number"
                  min={1}
                  className={adminInputClass}
                  value={form.variantaProdusId}
                  onChange={(e) =>
                    setForm({ ...form, variantaProdusId: e.target.value })
                  }
                />
              </AdminFormField>
            ) : (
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
                  onChange={(e) => setForm({ ...form, valoare: e.target.value })}
                />
              </AdminFormField>
            )}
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
            <AdminFormField label="Activă" htmlFor="rule-activa">
              <input
                id="rule-activa"
                type="checkbox"
                className="h-5 w-5"
                checked={form.esteActiva}
                onChange={(e) =>
                  setForm({ ...form, esteActiva: e.target.checked })
                }
              />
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

        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[40rem] text-left text-sm">
            <thead>
              <tr className="border-b border-black/10 text-xs uppercase tracking-wide opacity-70">
                <th className="py-2 pr-4">Scor minim</th>
                <th className="py-2 pr-4">Premiu</th>
                <th className="py-2 pr-4">Valabilitate</th>
                <th className="py-2 pr-4">Status</th>
                <th className="py-2">Acțiuni</th>
              </tr>
            </thead>
            <tbody>
              {snapshot.rules.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-4 text-sm opacity-70">
                    Nicio regulă încă. Creează prima regulă de premiere.
                  </td>
                </tr>
              ) : (
                snapshot.rules.map((rule) => (
                  <tr key={rule.id} className="border-b border-black/5">
                    <td className="py-2.5 pr-4 font-semibold">
                      ≥ {rule.scorMinim} puncte
                    </td>
                    <td className="py-2.5 pr-4">
                      {TIP_LABELS[rule.tipPremiu]} — {describeRule(rule)}
                    </td>
                    <td className="py-2.5 pr-4">{rule.valabilitateZile} zile</td>
                    <td className="py-2.5 pr-4">
                      {rule.esteActiva ? "Activă" : "Inactivă"}
                    </td>
                    <td className="py-2.5">
                      <div className="flex gap-2">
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
      </AdminPanel>

      <AdminPanel>
        <h2 className="text-lg font-semibold">Setări joc</h2>
        <div className="mt-4 flex flex-wrap items-end gap-4">
          <AdminFormField label="Joc activ pe site" htmlFor="settings-activ">
            <input
              id="settings-activ"
              type="checkbox"
              className="h-5 w-5"
              checked={settingsDraft.jocActiv}
              onChange={(e) =>
                setSettingsDraft({ ...settingsDraft, jocActiv: e.target.checked })
              }
            />
          </AdminFormField>
          <AdminFormField
            label="Premii pe zi / cont"
            htmlFor="settings-limita"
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
            className={adminPrimaryButtonClass}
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
      </AdminPanel>

      <AdminPanel>
        <h2 className="text-lg font-semibold">Premii revendicate</h2>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[46rem] text-left text-sm">
            <thead>
              <tr className="border-b border-black/10 text-xs uppercase tracking-wide opacity-70">
                <th className="py-2 pr-4">Cod</th>
                <th className="py-2 pr-4">Scor</th>
                <th className="py-2 pr-4">Premiu</th>
                <th className="py-2 pr-4">Status</th>
                <th className="py-2 pr-4">Expiră</th>
                <th className="py-2 pr-4">Comandă</th>
                <th className="py-2">Acțiuni</th>
              </tr>
            </thead>
            <tbody>
              {snapshot.rewards.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-4 text-sm opacity-70">
                    Niciun premiu revendicat încă.
                  </td>
                </tr>
              ) : (
                snapshot.rewards.map((reward) => (
                  <tr key={reward.id} className="border-b border-black/5">
                    <td className="py-2.5 pr-4 font-mono">{reward.cod}</td>
                    <td className="py-2.5 pr-4">{reward.scor ?? "—"}</td>
                    <td className="py-2.5 pr-4">
                      {TIP_LABELS[reward.tipPremiu]}
                      {reward.valoare ? ` — ${Number(reward.valoare)}` : ""}
                    </td>
                    <td className="py-2.5 pr-4 capitalize">{reward.status}</td>
                    <td className="py-2.5 pr-4">
                      {new Date(reward.expiraLa).toLocaleDateString("ro-RO")}
                    </td>
                    <td className="py-2.5 pr-4">
                      {reward.comandaId ? `#${reward.comandaId}` : "—"}
                    </td>
                    <td className="py-2.5">
                      {reward.status === "activ" ? (
                        <button
                          type="button"
                          className={adminGhostButtonClass}
                          onClick={() =>
                            void runAction(() =>
                              expireGameRewardAction({ id: reward.id }),
                            ).then(
                              (ok) => ok && toast.success("Cod expirat manual."),
                            )
                          }
                          disabled={busy}
                        >
                          Expiră codul
                        </button>
                      ) : null}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </AdminPanel>
    </div>
  );
}
