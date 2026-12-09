import { LucideIcon, Car, Heart, Scale, Home } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import LocalizedLink from "@/components/LocalizedLink";
import mascotPointing from "@/assets/mascotte-optimis-hd.png";

interface CategoryHeroProps {
  pageTitle: string;
  subtitle: string;
  buttonLabel: string;
  buttonIcon: LucideIcon;
  onButtonClick: () => void;
  breadcrumbKey?: string;
}

const insuranceCards = [
  { icon: Heart, titleKey: "nav.healthInsurance", href: "/assurance-sante" },
  { icon: Car, titleKey: "nav.carInsurance", href: "/assurance-voiture" },
  { icon: Scale, titleKey: "nav.legalProtection", href: "/protection-juridique" },
  { icon: Home, titleKey: "nav.homeInsurance", href: "/assurance-menage" },
];

const CategoryHero = ({
  pageTitle,
  subtitle,
  buttonLabel,
  buttonIcon: ButtonIcon,
  onButtonClick,
  breadcrumbKey,
}: CategoryHeroProps) => {
  const { t } = useTranslation();

  return (
    <section className="relative overflow-hidden bg-background pt-6 md:pt-8 pb-5">
      <div className="container grid lg:grid-cols-2 gap-8 items-center py-4 md:py-8">
        <div className="animate-fade-in-up text-center md:text-left min-w-0">
          <p className="text-xs md:text-sm text-muted-foreground mb-3 break-words">
            <LocalizedLink to="/" className="hover:text-primary transition-colors">{t("common.home")}</LocalizedLink>
            <span className="mx-1.5 text-optimis-gold">›</span>
            {breadcrumbKey ? t(breadcrumbKey) : pageTitle}
          </p>

          <div className="flex gap-1 md:gap-1.5 justify-center md:justify-start mb-4">
            {[...Array(5)].map((_, i) => (
              <span key={i} className="text-optimis-gold text-lg md:text-xl">★</span>
            ))}
          </div>

          <h1 className="font-heading text-3xl sm:text-4xl lg:text-5xl font-black leading-[1.06] mb-4 tracking-tight break-words">
            {pageTitle}
          </h1>
          <div className="h-[5px] w-24 rounded-full bg-gradient-to-r from-optimis-gold to-transparent mb-5 mx-auto md:mx-0" />
          <p className="text-base md:text-lg text-muted-foreground max-w-xl leading-relaxed mb-7 mx-auto md:mx-0 break-words">
            {subtitle}
          </p>

          <div className="flex flex-wrap gap-4 justify-center md:justify-start">
            <Button size="lg" className="gap-2" onClick={onButtonClick}>
              <ButtonIcon className="h-5 w-5" />
              {buttonLabel}
            </Button>
          </div>
        </div>

        {/* Mascot - desktop */}
        <div className="relative hidden lg:flex justify-center items-center min-h-[360px]">
          <div className="mascot-sun">
            <img src={mascotPointing} alt="Mascotte Optimis" className="w-[290px] xl:w-[320px] relative z-10 animate-float drop-shadow-2xl" />
          </div>
          <div className="absolute top-2 right-0 z-20 max-w-[220px] bg-card border border-border rounded-2xl rounded-br-md p-4 shadow-card">
            <p className="font-heading font-bold mb-1">Bonjour, moi c'est Opti&nbsp;!</p>
            <p className="text-sm text-muted-foreground">Je vous aide à comparer, gratuitement.</p>
          </div>
        </div>
      </div>

      {/* Mobile mascot */}
      <div className="lg:hidden flex justify-center -mb-2 relative z-10">
        <div className="mascot-sun">
          <img src={mascotPointing} alt="Mascotte Optimis" className="h-56 max-w-[92vw] w-auto animate-float drop-shadow-2xl" />
        </div>
      </div>

      {/* Quick Selection Bar */}
      <div className="container relative z-20 mt-4 md:mt-6">
        <div className="bg-card rounded-2xl md:rounded-3xl shadow-premium border border-border p-3 md:p-4">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-2 md:gap-3">
            {insuranceCards.map((card) => (
              <LocalizedLink
                key={card.href}
                to={card.href}
                className="flex items-center gap-3 p-3 rounded-2xl transition-all duration-300 hover:bg-optimis-mint/60 hover:-translate-y-0.5 group"
              >
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-optimis-mint text-optimis-green transition-transform duration-300 group-hover:scale-110">
                  <card.icon className="h-5 w-5" />
                </span>
                <span className="font-heading font-semibold text-sm md:text-base text-foreground">{t(card.titleKey)}</span>
              </LocalizedLink>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};

export default CategoryHero;
