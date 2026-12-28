import { useTranslation } from "react-i18next";
import Layout from "@/components/layout/Layout";
import Seo from "@/components/Seo";
import { YEAR } from "@/lib/seo";
import HealthInsuranceFormLegacy from "@/components/forms/legacy/HealthInsuranceFormLegacy";
import { Shield, CheckCircle, Clock, BadgePercent, HeartPulse } from "lucide-react";

// ============================================================================
// LP Google — /lp-google
// ----------------------------------------------------------------------------
// Reprend l'ANCIENNE expérience assurance maladie (formulaire + design d'avant la
// refonte « tunnel 1-question/étape »), servie spécifiquement pour Google Ads.
//   • Formulaire legacy isolé (HealthInsuranceFormLegacy + FormContainerLegacy…)
//     → n'impacte pas le tunnel actuel /assurance-maladie-landing.
//   • Même envoi de lead : formType "health-insurance" (Zapier + BD identiques).
//   • noindex : c'est une LP publicitaire, on évite le doublon SEO avec le tunnel.
// ============================================================================
const LpGoogleSante = () => {
  const { t } = useTranslation();

  return (
    <>
      <Seo
        title={`Comparateur assurance maladie ${YEAR} – devis gratuit`}
        description="Comparez gratuitement les primes d'assurance maladie en Suisse et économisez. Devis rapide, sans engagement."
        canonicalPath="lp-google"
        noindex
      />
      <Layout>
        <div className="min-h-screen bg-gradient-to-b from-emerald-50 to-background">
          <section className="py-8 md:py-12">
            <div className="container mx-auto px-4">
              {/* Hero intro section */}
              <div className="max-w-3xl mx-auto text-center mb-5 md:mb-8">
                <div className="flex gap-1 justify-center mb-2">
                  {[...Array(5)].map((_, i) => (
                    <span key={i} className="text-accent text-lg md:text-xl drop-shadow-sm">★</span>
                  ))}
                </div>
                <h1 className="font-heading text-xl sm:text-2xl md:text-3xl lg:text-4xl font-black leading-tight text-foreground tracking-tight uppercase mb-2">
                  {t("comparators.health.heroTitle", "COMPARATEUR {{year}} : L'ASSURANCE MALADIE LA MOINS CHÈRE")}
                </h1>
                <p className="text-sm md:text-base text-muted-foreground mb-3 max-w-xl mx-auto">
                  {t("comparators.health.heroSubtitle", "Comparez et obtenez les meilleures garanties au meilleur prix pour vos proches et vous-même.")}
                </p>
                <div className="flex flex-col items-start gap-1.5 max-w-md mx-auto text-left">
                  <div className="flex items-center gap-2 text-primary font-semibold text-xs md:text-sm">
                    <Clock className="h-4 w-4 shrink-0" />
                    {t("comparators.health.heroBullet1", "En 2 minutes")}
                  </div>
                  <div className="flex items-center gap-2 text-primary font-semibold text-xs md:text-sm">
                    <BadgePercent className="h-4 w-4 shrink-0" />
                    {t("comparators.health.heroBullet2", "Plus de 2'900 CHF d'économies")}
                  </div>
                  <div className="flex items-center gap-2 text-primary font-semibold text-xs md:text-sm">
                    <HeartPulse className="h-4 w-4 shrink-0" />
                    {t("comparators.health.heroBullet3", "Assurance Maladie et Complémentaire Santé")}
                  </div>
                </div>
              </div>

              {/* Form (legacy) */}
              <HealthInsuranceFormLegacy />

              {/* Text Content - En bas */}
              <div className="max-w-3xl mx-auto text-center mt-12 pt-8 border-t border-border/50">
                <div className="inline-flex items-center gap-2 bg-primary/10 text-primary px-4 py-2 rounded-full text-sm font-medium mb-4">
                  <Shield className="h-4 w-4" />
                  {t("comparators.health.badge")}
                </div>
                <h2 className="text-2xl md:text-3xl font-bold mb-4">
                  {t("comparators.health.title")}
                </h2>
                <p className="text-lg text-muted-foreground mb-6">
                  {t("comparators.health.subtitle")}
                </p>

                {/* Trust Indicators */}
                <div className="flex flex-wrap justify-center gap-6 text-sm text-muted-foreground">
                  <div className="flex items-center gap-2">
                    <CheckCircle className="h-4 w-4 text-green-500" />
                    {t("comparators.trust.free")}
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle className="h-4 w-4 text-green-500" />
                    {t("comparators.trust.noCommitment")}
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle className="h-4 w-4 text-green-500" />
                    {t("comparators.trust.dataProtected")}
                  </div>
                </div>
              </div>
            </div>
          </section>
        </div>
      </Layout>
    </>
  );
};

export default LpGoogleSante;
