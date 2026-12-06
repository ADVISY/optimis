import { useTranslation } from "react-i18next";
import FormAppShell from "@/components/layout/FormAppShell";
import FormHero from "@/components/forms/FormHero";
import LppForm from "@/components/forms/LppForm";

const ComparateurLpp = () => {
  const { t } = useTranslation();

  return (
    <FormAppShell>
      <FormHero
        title={t("lpp.heroTitle", "Tu as peut-être des milliers de francs oubliés en Suisse")}
        titleMobile={t("lpp.heroTitleMobile", { defaultValue: "Des milliers de francs oubliés ?" })}
      />

      <p className="mx-auto max-w-2xl shrink-0 text-center text-[11px] leading-tight md:text-sm font-semibold text-emerald-700 mb-1.5 md:mb-3">
        ✅ {t("lpp.socialProof", "Déjà plus de 9 000 Suisses ont retrouvé leurs avoirs")}
      </p>

      <LppForm />
    </FormAppShell>
  );
};

export default ComparateurLpp;
