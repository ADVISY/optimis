import { forwardRef, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  Menu, Phone, HeartPulse, Car, Scale, Home, Plus, Smartphone, CreditCard,
  FileX, Banknote, Briefcase, Landmark, KeyRound, Receipt, ChevronRight,
} from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger, SheetTitle } from "@/components/ui/sheet";
import {
  NavigationMenu, NavigationMenuContent, NavigationMenuItem, NavigationMenuLink,
  NavigationMenuList, NavigationMenuTrigger,
} from "@/components/ui/navigation-menu";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import LocalizedLink from "@/components/LocalizedLink";
import logo from "@/assets/logo.svg";
import llamaMascot from "@/assets/llama-mascot.png";
import { WHATSAPP_DISPLAY, whatsappUrl } from "@/lib/contact";

const assurancesCategories = [
  { id: "sante", labelKey: "nav.healthInsurance", icon: HeartPulse, href: "/assurance-sante", subLinks: [
    { labelKey: "megaMenu.complementaryInsurance", href: "/assurance-complementaire-offres" },
    { labelKey: "megaMenu.prenatalInsurance", href: "/assurance-prenatale-offres" },
    { labelKey: "megaMenu.healthSubsidy", href: "/blog/subside-dassurance-maladie-comment-ca-marche-et-comment-faire-sa-demande" },
  ]},
  { id: "vehicule", labelKey: "nav.carInsurance", icon: Car, href: "/assurance-voiture", subLinks: [
    { labelKey: "megaMenu.compareAutoInsurance", href: "/assurance-voiture" },
  ]},
  { id: "juridique", labelKey: "nav.legalProtection", icon: Scale, href: "/protection-juridique", subLinks: [
    { labelKey: "megaMenu.legalProtectionSwitzerland", href: "/blog/le-meilleur-de-la-protection-juridique-en-suisse" },
  ]},
  { id: "menage", labelKey: "nav.homeInsurance", icon: Home, href: "/assurance-menage", subLinks: [
    { labelKey: "megaMenu.homeInsurance7Things", href: "/blog/lassurance-menage-en-suisse-les-7-choses-a-savoir" },
  ]},
  { id: "professionnel", labelKey: "nav.professionalInsurance", icon: Briefcase, href: "/assurance-professionnelle", subLinks: [
    { labelKey: "megaMenu.proRcPro", href: "/assurance-entreprise-offres" },
  ]},
  { id: "autres", labelKey: "nav.otherInsurances", icon: Plus, href: "/blog", subLinks: [
    { labelKey: "common.seeAllArticles", href: "/blog" },
  ]},
];

const financesCategories = [
  { id: "vie", labelKey: "nav.lifeInsurance", icon: HeartPulse, href: "/assurance-vie", subLinks: [
    { labelKey: "megaMenu.in2Minutes", href: "/3eme-pilier-offres" },
    { labelKey: "megaMenu.prepareRetirement", href: "/blog/la-retraite-en-suisse" },
  ]},
  { id: "hypotheque", labelKey: "nav.mortgage", icon: Banknote, href: "/hypotheque", subLinks: [
    { labelKey: "megaMenu.compareMortgages", href: "/hypotheque-offres" },
    { labelKey: "megaMenu.mortgageTypes", href: "/hypotheque" },
  ]},
  { id: "proprietaire", labelKey: "nav.becomeOwner", icon: KeyRound, href: "/plan-premier-achat", subLinks: [
    { labelKey: "nav.becomeOwnerGuide", href: "/devenir-proprietaire" },
  ]},
  { id: "lpp", labelKey: "nav.lpp", icon: Landmark, href: "/avoirs-lpp", subLinks: [
    { labelKey: "nav.lppCompare", href: "/avoirs-lpp-libre-passage" },
  ]},
];

const servicesCategories = [
  { id: "estimation", labelKey: "nav.realEstate", icon: Home, href: "/estimation-immobiliere", subLinks: [
    { labelKey: "nav.realEstateCompare", href: "/estimation-immobiliere-gratuite" },
  ]},
  { id: "mobile", labelKey: "nav.mobilePackage", icon: Smartphone, href: "/forfait-mobile", subLinks: [
    { labelKey: "megaMenu.mobileSubscriptions", href: "/forfait-mobile" },
  ]},
  { id: "subside", labelKey: "nav.subsidyInsurance", icon: CreditCard, href: "/subside-assurance-maladie", subLinks: [
    { labelKey: "megaMenu.requestSubsidy", href: "/subside-assurance-maladie" },
  ]},
  { id: "resiliation", labelKey: "nav.termination", icon: FileX, href: "/resiliation", subLinks: [
    { labelKey: "megaMenu.terminateInsurance", href: "/resiliation" },
  ]},
  { id: "declaration-impot", labelKey: "Déclaration d'impôt", icon: Receipt, href: "/declaration-impot", subLinks: [
    { labelKey: "Préparer ma déclaration", href: "/declaration-impot" },
  ]},
];

interface MegaMenuProps { categories: typeof assurancesCategories; ctaTextKey: string; }

const MegaMenuContent = forwardRef<HTMLDivElement, MegaMenuProps>(({ categories, ctaTextKey }, ref) => {
  const [active, setActive] = useState(categories[0]?.id || "");
  const activeItem = categories.find((c) => c.id === active);
  const { t } = useTranslation();
  const ctaHref = activeItem?.href || "/";
  return (
    <div ref={ref} className="flex w-[880px] overflow-hidden rounded-3xl border border-border bg-card shadow-premium animate-scale-in">
      <div className="w-[290px] bg-optimis-mint/50 py-5">
        {categories.map((c) => {
          const Icon = c.icon; const isActive = active === c.id;
          return (
            <button key={c.id}
              className={`group flex w-full items-center gap-3 px-6 py-3.5 text-left transition-all ${isActive ? "bg-card" : "hover:bg-card/60"}`}
              onMouseEnter={() => setActive(c.id)} onFocus={() => setActive(c.id)}>
              <span className={`flex h-10 w-10 items-center justify-center rounded-xl transition-all ${isActive ? "bg-primary text-white" : "bg-card text-primary"}`}>
                <Icon className="h-5 w-5" />
              </span>
              <span className={`font-heading font-semibold ${isActive ? "text-primary" : "text-foreground"}`}>{t(c.labelKey, c.labelKey)}</span>
            </button>
          );
        })}
      </div>
      <div className="flex-1 p-8">
        <div className="flex gap-8">
          <div className="flex-1">
            <h3 className="eyebrow mb-5">{t("common.readMore")}</h3>
            <ul className="space-y-3">
              {activeItem?.subLinks.map((link, i) => (
                <li key={i}>
                  <NavigationMenuLink asChild>
                    <LocalizedLink to={link.href} className="group flex items-center gap-2 rounded-xl px-3 py-2 text-lg text-foreground/80 transition-all hover:bg-optimis-mint/60 hover:text-primary">
                      <ChevronRight className="h-4 w-4 text-optimis-gold" />
                      {t(link.labelKey, link.labelKey)}
                    </LocalizedLink>
                  </NavigationMenuLink>
                </li>
              ))}
            </ul>
          </div>
          <div className="w-[210px] flex flex-col items-center text-center">
            <div className="mascot-sun mb-4"><img src={llamaMascot} alt="Optimis" className="w-36 h-auto animate-float" /></div>
            <p className="font-heading font-bold text-primary mb-1">{t("common.getQuote")}</p>
            <p className="text-sm text-muted-foreground mb-4">{t("common.freeAndNoCommitment")}</p>
            <NavigationMenuLink asChild>
              <LocalizedLink to={ctaHref}><Button size="default" className="w-full">{t(ctaTextKey, ctaTextKey)}</Button></LocalizedLink>
            </NavigationMenuLink>
          </div>
        </div>
      </div>
    </div>
  );
});
MegaMenuContent.displayName = "MegaMenuContent";

const triggerCls = "bg-transparent text-foreground hover:text-primary hover:bg-optimis-mint/60 focus:bg-optimis-mint/60 data-[state=open]:bg-optimis-mint/70 data-[state=open]:text-primary rounded-xl font-heading text-lg font-semibold h-11 px-4";

const Header = () => {
  const [isOpen, setIsOpen] = useState(false);
  const { t } = useTranslation();
  const mobileSections = [
    { titleKey: "nav.insurances", cats: assurancesCategories },
    { titleKey: "nav.finances", cats: financesCategories },
    { titleKey: "nav.services", cats: servicesCategories },
  ];
  return (
    <>
      {/* Announce bar */}
      <div className="bg-optimis-gold text-optimis-ink text-center font-heading font-bold text-sm py-2 px-4">
        {t("header.announce", "Comparez gratuitement les meilleures assurances suisses. Sans engagement.")}
      </div>
      {/* Info bar */}
      <div className="hidden md:block bg-background border-b border-border text-sm text-muted-foreground">
        <div className="container-wide flex h-10 items-center justify-between">
          <div>Une question ? Écrivez-nous sur WhatsApp · <a href={whatsappUrl()} target="_blank" rel="noopener noreferrer" className="font-semibold text-foreground hover:text-optimis-gold">{WHATSAPP_DISPLAY}</a></div>
          <div className="flex items-center gap-5">
            <Link to="/connexion" className="hover:text-foreground">{t("nav.login", "Espace client")}</Link>
            <LocalizedLink to="/faq" className="hover:text-foreground">Aide</LocalizedLink>
          </div>
        </div>
      </div>

      <header className="sticky top-0 z-50 w-full bg-background/90 backdrop-blur-md border-b border-border">
        <div className="container-wide flex h-[72px] items-center gap-6">
          <LocalizedLink to="/" className="flex items-center transition-transform hover:scale-105">
            <img src={logo} alt="Optimis" className="h-9" />
          </LocalizedLink>

          <NavigationMenu className="hidden lg:flex flex-1 justify-start">
            <NavigationMenuList className="gap-1">
              <NavigationMenuItem>
                <NavigationMenuTrigger className={triggerCls}>{t("nav.insurances")}</NavigationMenuTrigger>
                <NavigationMenuContent className="p-0"><MegaMenuContent categories={assurancesCategories} ctaTextKey="common.compareOffers" /></NavigationMenuContent>
              </NavigationMenuItem>
              <NavigationMenuItem>
                <NavigationMenuTrigger className={triggerCls}>{t("nav.finances")}</NavigationMenuTrigger>
                <NavigationMenuContent className="p-0"><MegaMenuContent categories={financesCategories} ctaTextKey="common.compareOffers" /></NavigationMenuContent>
              </NavigationMenuItem>
              <NavigationMenuItem>
                <NavigationMenuTrigger className={triggerCls}>{t("nav.services")}</NavigationMenuTrigger>
                <NavigationMenuContent className="p-0"><MegaMenuContent categories={servicesCategories} ctaTextKey="services.seeServices" /></NavigationMenuContent>
              </NavigationMenuItem>
              <NavigationMenuItem>
                <LocalizedLink to="/blog" className="inline-flex h-11 items-center rounded-xl px-4 font-heading text-lg font-semibold text-foreground transition-all hover:text-primary hover:bg-optimis-mint/60">{t("nav.blog")}</LocalizedLink>
              </NavigationMenuItem>
            </NavigationMenuList>
          </NavigationMenu>

          <div className="hidden lg:flex items-center gap-3 ml-auto">
            <LanguageSwitcher />
            <Button asChild variant="white" size="sm"><LocalizedLink to="/comparer">{t("common.getQuote2min", "Mon devis en 2 min")}</LocalizedLink></Button>
            <Button asChild size="sm" className="gap-2"><LocalizedLink to="/rendez-vous"><Phone className="h-4 w-4" />{t("common.beCalledBack", "Être rappelé")}</LocalizedLink></Button>
          </div>

          {/* Mobile */}
          <div className="flex lg:hidden items-center gap-2 ml-auto">
            <Button asChild size="sm"><LocalizedLink to="/rendez-vous">{t("common.beCalledBack", "Être rappelé")}</LocalizedLink></Button>
            <Sheet open={isOpen} onOpenChange={setIsOpen}>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon" className="h-11 w-11"><Menu className="h-6 w-6" /><span className="sr-only">Menu</span></Button>
              </SheetTrigger>
              <SheetContent side="right" className="w-[330px] sm:w-[380px] overflow-y-auto bg-background p-0">
                <SheetTitle className="sr-only">Menu</SheetTitle>
                <div className="flex flex-col gap-6 p-7">
                  <LocalizedLink to="/" onClick={() => setIsOpen(false)}><img src={logo} alt="Optimis" className="h-9" /></LocalizedLink>
                  {mobileSections.map((sec) => (
                    <div key={sec.titleKey} className="space-y-1.5">
                      <p className="eyebrow mb-2">{t(sec.titleKey)}</p>
                      {sec.cats.map((c) => {
                        const Icon = c.icon;
                        return (
                          <LocalizedLink key={c.id} to={c.href} onClick={() => setIsOpen(false)}
                            className="flex items-center gap-3 rounded-xl py-2.5 px-3 text-base text-foreground/85 transition-all hover:bg-optimis-mint/60 hover:text-primary">
                            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-optimis-mint text-primary"><Icon className="h-4 w-4" /></span>
                            {t(c.labelKey, c.labelKey)}
                          </LocalizedLink>
                        );
                      })}
                    </div>
                  ))}
                  <LocalizedLink to="/blog" onClick={() => setIsOpen(false)} className="font-heading font-semibold py-2 px-3 hover:text-primary">{t("nav.blog")}</LocalizedLink>
                  <div className="flex flex-col gap-3 pt-2">
                    <LanguageSwitcher />
                    <Button asChild className="w-full"><LocalizedLink to="/rendez-vous" onClick={() => setIsOpen(false)}>{t("common.beCalledBack", "Être rappelé")}</LocalizedLink></Button>
                    <Button asChild variant="white" className="w-full"><LocalizedLink to="/comparer" onClick={() => setIsOpen(false)}>{t("common.getQuote2min", "Mon devis en 2 min")}</LocalizedLink></Button>
                  </div>
                </div>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </header>
    </>
  );
};

export default Header;
