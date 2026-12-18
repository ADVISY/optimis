// Estimation indicative de l'économie d'impôt annuelle liée au pilier 3a.
// Sert d'« effet waouh » dans le tunnel 3a : on montre une FOURCHETTE, jamais
// un montant garanti (taux marginal approximatif par canton × tranche de revenu).

import {
  cantonTaxRates,
  MAX_PILLAR3A_CONTRIBUTION_EMPLOYED,
  MAX_PILLAR3A_CONTRIBUTION_SELF_EMPLOYED,
} from "@/data/pillar3aProducts";

export type Pillar3Status = "employee" | "self-employed" | "executive" | "other";
export type IncomeRange = "0-50000" | "50000-80000" | "80000-120000" | "120000-200000" | "200000+";

/** Revenu représentatif de chaque tranche (CHF/an). */
const INCOME_MIDPOINT: Record<IncomeRange, number> = {
  "0-50000": 40000,
  "50000-80000": 65000,
  "80000-120000": 100000,
  "120000-200000": 150000,
  "200000+": 220000,
};

/**
 * `cantonTaxRates` = taux marginal approximatif pour un revenu moyen (~100k).
 * La progressivité de l'impôt suisse est approchée par un facteur par tranche.
 */
const PROGRESSIVITY: Record<IncomeRange, number> = {
  "0-50000": 0.6,
  "50000-80000": 0.85,
  "80000-120000": 1,
  "120000-200000": 1.2,
  "200000+": 1.4,
};

/** Taux moyen suisse utilisé pour « autre canton ». */
const DEFAULT_RATE = 0.21;
const MAX_MARGINAL_RATE = 0.45;

export interface TaxSavingEstimate {
  /** Versement 3a maximal déductible retenu pour le calcul (CHF/an). */
  maxContribution: number;
  /** Fourchette d'économie d'impôt annuelle (CHF, arrondie à 50). */
  low: number;
  high: number;
}

const round50 = (n: number) => Math.round(n / 50) * 50;

export function estimateTaxSaving(
  status: Pillar3Status | string,
  incomeRange: IncomeRange | string,
  canton: string,
): TaxSavingEstimate | null {
  const income = INCOME_MIDPOINT[incomeRange as IncomeRange];
  if (!income) return null;

  // Indépendant sans caisse de pension : 20 % du revenu, plafonné.
  const maxContribution =
    status === "self-employed"
      ? Math.min(Math.round(income * 0.2), MAX_PILLAR3A_CONTRIBUTION_SELF_EMPLOYED)
      : MAX_PILLAR3A_CONTRIBUTION_EMPLOYED;

  const baseRate = cantonTaxRates[canton] ?? DEFAULT_RATE;
  const marginal = Math.min(baseRate * PROGRESSIVITY[incomeRange as IncomeRange], MAX_MARGINAL_RATE);
  const saving = maxContribution * marginal;

  return {
    maxContribution,
    low: round50(saving * 0.85),
    high: round50(saving * 1.15),
  };
}

/** Nombre de jours restants avant le 31 décembre (date limite de versement). */
export function daysUntilYearEnd(now: Date = new Date()): number {
  const end = new Date(now.getFullYear(), 11, 31, 23, 59, 59);
  return Math.max(0, Math.ceil((end.getTime() - now.getTime()) / 86_400_000));
}
