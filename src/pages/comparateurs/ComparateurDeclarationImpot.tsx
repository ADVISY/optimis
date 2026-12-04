import { useTranslation } from "react-i18next";
import FormAppShell from "@/components/layout/FormAppShell";
import FormHero from "@/components/forms/FormHero";
import DeclarationImpotForm from "@/components/forms/DeclarationImpotForm";

const ComparateurDeclarationImpot = () => {
  const { t } = useTranslation();

  return (
    <FormAppShell>
      <FormHero
        title={t(
          "comparators.declarationImpot.heroTitle",
          "DÉCLARATION D'IMPÔT : UN CONSEILLER PRÉPARE ET OPTIMISE LA VÔTRE",
        )}
        titleMobile={t("comparators.declarationImpot.heroTitleMobile", { defaultValue: "DÉCLARATION D'IMPÔT" })}
      />

      <DeclarationImpotForm />
    </FormAppShell>
  );
};

export default ComparateurDeclarationImpot;
