import { afterEach, describe, expect, it, vi } from "vitest";
import { pillar3aLimits } from "@/data/pillar3aProducts";

describe("plafond du pilier 3a selon l'année", () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.resetModules();
  });

  it("bascule le 28 décembre, heure suisse", () => {
    expect(pillar3aLimits(new Date("2026-12-27T22:59:59Z"))).toMatchObject({ employed: 7258, selfEmployed: 36288 });
    expect(pillar3aLimits(new Date("2026-12-27T23:00:00Z"))).toMatchObject({ employed: 7373, selfEmployed: 36864 });
    expect(pillar3aLimits(new Date("2028-06-01T12:00:00Z")).employed).toBe(7373);
  });

  it.each([
    ["2026-12-20T12:00:00Z", 7258, "7'258", "2026"],
    ["2026-12-28T12:00:00Z", 7373, "7'373", "2027"],
    ["2027-06-02T12:00:00Z", 7373, "7'373", "2027"],
  ])("textes et calcul le %s", async (date, max, label, year) => {
    vi.useFakeTimers({ now: new Date(date), toFake: ["Date"] });
    vi.resetModules();
    const { default: i18n } = await import("@/i18n");
    const { estimateTaxSaving } = await import("@/utils/pillar3aTaxSaving");
    expect(estimateTaxSaving("employee", "80000-120000", "VD")?.maxContribution).toBe(max);
    for (const lng of ["fr", "de", "it"]) {
      expect(i18n.t("pillar3Tax.subtitle", { lng })).toContain(`CHF ${label}`);
      expect(i18n.t("pillar3Tax.subtitle", { lng })).toContain(year);
    }
    for (const lng of ["fr", "de", "it", "en", "pt", "tr"]) {
      expect(i18n.t("lifeInsurance.maxDeduction", { lng })).toContain(label);
      expect(i18n.t("lifeInsurance.maxDeductionDesc", { lng })).toContain(year);
      expect(i18n.t("comparators.pillar3.heroTitle", { lng })).toContain(year);
    }
  });
});
