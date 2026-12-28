import { useTranslation } from "react-i18next";
import FormAppShell from "@/components/layout/FormAppShell";
import FormHero from "@/components/forms/FormHero";
import Pillar3TaxForm from "@/components/forms/Pillar3TaxForm";

// Landing des campagnes 3e pilier (Meta / Google) : hook « argent » en titre,
// puis le tunnel économie d'impôt (résultat instantané avant les coordonnées).
const ComparateurPilier3 = () => {
  const { t } = useTranslation();

  return (
    <FormAppShell>
      <FormHero
        title={t("pillar3Tax.heroTitle", "Combien d'impôts allez-vous récupérer avec un 3e pilier ?")}
        titleMobile={t("pillar3Tax.heroTitleMobile", { defaultValue: "Combien d'impôts allez-vous récupérer ?" })}
      />

      <p className="mx-auto max-w-2xl shrink-0 text-center text-[11px] leading-tight md:text-sm font-semibold text-emerald-700 mb-1.5 md:mb-3">
        ✅ {t("pillar3Tax.subtitle", "Calcul gratuit selon votre canton · 30 secondes · Jusqu'à CHF {{max3a}} déductibles en {{year}}")}
      </p>

      <Pillar3TaxForm />
    </FormAppShell>
  );
};

export default ComparateurPilier3;
