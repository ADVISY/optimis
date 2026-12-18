import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import Layout from "@/components/layout/Layout";
import { Button } from "@/components/ui/button";
import { CheckCircle, Phone, Clock, Shield, PiggyBank, FileText } from "lucide-react";
import LocalizedLink from "@/components/LocalizedLink";
import AvisPromptDialog from "@/components/AvisPromptDialog";
import { fireLeadConversion, getLastLeadId } from "@/lib/leadTracking";

const formatCHF = (n: number) => new Intl.NumberFormat("de-CH", { maximumFractionDigits: 0 }).format(n);

// Page de remerciement du tunnel 3a : déclenche les conversions (Meta Lead,
// TikTok, Google Ads, Snap) puis rappelle l'économie estimée.
const MerciPilier3 = () => {
  const { t } = useTranslation();
  const [estimate, setEstimate] = useState<{ low: number; high: number } | null>(null);

  useEffect(() => {
    fireLeadConversion({
      pageKey: "merci-3a",
      leadId: getLastLeadId(),
      formType: "pillar-3a",
      // TODO : remplacer par l'étiquette d'une conversion Google Ads dédiée « Lead 3a » quand elle sera créée.
      googleAdsSendTo: "AW-16586911321/1MwiCK30gpAcENncoOU9",
    });
    try {
      const raw = sessionStorage.getItem("pillar3_tax_estimate");
      if (raw) {
        const data = JSON.parse(raw) as { low?: number; high?: number };
        if (data.low && data.high) setEstimate({ low: data.low, high: data.high });
      }
    } catch { /* sessionStorage indisponible (navigation privée) */ }
  }, []);

  const steps = [
    { icon: Clock, text: t("thankYouPillar3.step1", "Un conseiller analyse votre situation (canton, revenu, 3a actuel)") },
    { icon: Phone, text: t("thankYouPillar3.step2", "Il vous appelle pour vous présenter les solutions banque et assurance") },
    { icon: FileText, text: t("thankYouPillar3.step3", "Vous choisissez librement, sans aucun engagement") },
  ];

  return (
    <Layout>
      <div className="min-h-screen bg-gradient-to-b from-emerald-50 to-background">
        <div className="container py-16 md:py-24">
          <div className="max-w-2xl mx-auto text-center">
            <div className="w-20 h-20 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-6">
              <CheckCircle className="h-12 w-12 text-primary" />
            </div>

            {estimate && (
              <div className="bg-primary/10 border-2 border-primary/30 rounded-2xl p-6 md:p-8 mb-8">
                <div className="flex items-center justify-center gap-2 mb-2 text-primary">
                  <PiggyBank className="h-6 w-6" />
                  <span className="font-semibold uppercase text-sm tracking-wide">
                    {t("thankYouPillar3.estimateLabel", "Vos résultats : économie d'impôt estimée")}
                  </span>
                </div>
                <p className="text-4xl md:text-5xl font-black text-primary mb-2">
                  CHF {formatCHF(estimate.low)} – {formatCHF(estimate.high)}
                </p>
                <p className="text-sm text-muted-foreground">
                  {t("thankYouPillar3.estimateDetail", "d'impôts en moins chaque année, en versant le maximum sur un 3e pilier. Estimation indicative selon le taux moyen de votre canton et de votre revenu : votre conseiller vous donnera le montant exact. Ne constitue pas un conseil fiscal ou financier.")}
                </p>
              </div>
            )}

            <h1 className="text-3xl md:text-4xl font-bold mb-4 text-foreground">
              {t("thankYouPillar3.title", "Merci, votre demande est enregistrée !")}
            </h1>
            <p className="text-lg text-muted-foreground mb-8 max-w-lg mx-auto">
              {t("thankYouPillar3.message", "Votre demande 3e pilier est enregistrée. Un conseiller vous contacte très prochainement.")}
            </p>

            <div className="bg-card rounded-2xl border p-6 md:p-8 mb-8 text-left">
              <h2 className="text-xl font-semibold mb-4 text-foreground">
                {t("thankYouPillar3.nextStepsTitle", "Prochaines étapes")}
              </h2>
              <div className="space-y-4">
                {steps.map(({ icon: Icon, text }) => (
                  <div key={text} className="flex items-start gap-3">
                    <Icon className="h-5 w-5 text-primary mt-0.5 shrink-0" />
                    <p className="font-medium text-foreground">{text}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap justify-center gap-6 text-sm text-muted-foreground mb-8">
              <div className="flex items-center gap-2"><Shield className="h-4 w-4 text-primary" />{t("comparators.trust.free")}</div>
              <div className="flex items-center gap-2"><Shield className="h-4 w-4 text-primary" />{t("comparators.trust.noCommitment")}</div>
              <div className="flex items-center gap-2"><Shield className="h-4 w-4 text-primary" />{t("comparators.trust.dataProtected")}</div>
            </div>

            <LocalizedLink to="/">
              <Button size="lg" className="px-8">{t("thankYou.backHome", "Retour à l'accueil")}</Button>
            </LocalizedLink>
          </div>
        </div>
      </div>
      <AvisPromptDialog />
    </Layout>
  );
};

export default MerciPilier3;
