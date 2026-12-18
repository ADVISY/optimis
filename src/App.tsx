import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { blogPosts } from "@/data/blogPosts";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate, useParams } from "react-router-dom";
import { useEffect } from "react";
import ScrollToTop from "@/components/ScrollToTop";
import { useTranslation } from "react-i18next";
import Index from "./pages/Index";
import Blog from "./pages/Blog";
import BlogPost from "./pages/BlogPost";
import Comparer from "./pages/Comparer";
import AssuranceVoiture from "./pages/AssuranceVoiture";
import AssuranceSante from "./pages/AssuranceSante";
import AssurancePrenatale from "./pages/AssurancePrenatale";
import AssuranceComplementaire from "./pages/AssuranceComplementaire";
import ProtectionJuridique from "./pages/ProtectionJuridique";
import AssuranceMenage from "./pages/AssuranceMenage";
import AssuranceVie from "./pages/AssuranceVie";
import Hypotheque from "./pages/Hypotheque";
import DevenirProprietaire from "./pages/DevenirProprietaire";
import AssurancePro from "./pages/AssurancePro";
import Services from "./pages/Services";
import ForfaitMobile from "./pages/ForfaitMobile";
import SubsideAssuranceMaladie from "./pages/SubsideAssuranceMaladie";
import Resiliation from "./pages/Resiliation";
import PrivacyPolicy from "./pages/PrivacyPolicy";
import LegalNotice from "./pages/LegalNotice";
import TermsOfService from "./pages/TermsOfService";
import About from "./pages/About";
import Contact from "./pages/Contact";
import FAQ from "./pages/FAQ";
import ThankYou from "./pages/ThankYou";
import RendezVous from "./pages/RendezVous";
import MerciHypotheque from "./pages/MerciHypotheque";
import MerciLpp from "./pages/MerciLpp";
import MerciPilier3 from "./pages/MerciPilier3";
import { MerciEstimation, MerciPartenaire, MerciSubside, MerciResiliation, MerciPrenatal } from "./pages/MerciGeneric";
import Insurances from "./pages/Insurances";
import NotFound from "./pages/NotFound";
import { languages } from "./i18n";

// Comparator/Landing pages
import ComparateurSante from "./pages/comparateurs/ComparateurSante";
import LpGoogleSante from "./pages/LpGoogleSante";
import ComparateurVoiture from "./pages/comparateurs/ComparateurVoiture";
import ComparateurMenage from "./pages/comparateurs/ComparateurMenage";
import ComparateurProtectionJuridique from "./pages/comparateurs/ComparateurProtectionJuridique";
import ComparateurSubside from "./pages/comparateurs/ComparateurSubside";
import ComparateurResiliation from "./pages/comparateurs/ComparateurResiliation";
import ComparateurDeclarationImpot from "./pages/comparateurs/ComparateurDeclarationImpot";
import ComparateurPilier3 from "./pages/comparateurs/ComparateurPilier3";
import ComparateurHypotheque from "./pages/comparateurs/ComparateurHypotheque";
import PlanPremierAchat from "./pages/PlanPremierAchat";
import ComparateurPremierAchat from "./pages/comparateurs/ComparateurPremierAchat";
import ComparateurProfessionnel from "./pages/comparateurs/ComparateurProfessionnel";
import ComparateurLpp from "./pages/comparateurs/ComparateurLpp";
import ComparateurPrenatal from "./pages/comparateurs/ComparateurPrenatal";
import AvoirsLpp from "./pages/AvoirsLpp";
import EstimationImmobiliere from "./pages/EstimationImmobiliere";
import ComparateurEstimation from "./pages/comparateurs/ComparateurEstimation";
import Partenaires from "./pages/Partenaires";
import ComparateurComplementaire from "./pages/comparateurs/ComparateurComplementaire";
import GroupeMutuel from "./pages/GroupeMutuel";
import Avis from "./pages/Avis";

import { localizedRoutes } from "./utils/localizedRoutes";
import Seo from "@/components/Seo";
import AdminRouter from "./admin/AdminRouter";
import PartnerRouter from "./partner/PartnerRouter";
import PortalLogin from "./pages/PortalLogin";
import { Analytics } from "@vercel/analytics/react";

const queryClient = new QueryClient();

// Wrapper component to handle language from URL
const LanguageWrapper = ({ children }: { children: React.ReactNode }) => {
  const { lang } = useParams<{ lang: string }>();
  const { i18n } = useTranslation();

  useEffect(() => {
    if (lang && languages.some(l => l.code === lang) && i18n.language !== lang) {
      i18n.changeLanguage(lang);
    }
  }, [lang, i18n]);

  return <>{children}</>;
};

// Helper to create routes for all language variants of a path
const createLocalizedRoutes = (routeKey: keyof typeof localizedRoutes, element: React.ReactNode) => {
  const routes = localizedRoutes[routeKey];
  const uniqueSlugs = [...new Set([routes.fr, routes.de, routes.it])];
  return uniqueSlugs.map(slug => (
    <Route
      key={`${routeKey}-${slug}`}
      path={`/${slug}`}
      element={<><Seo routeKey={String(routeKey)} />{element}</>}
    />
  ));
};

// Routes component with language prefix
const LanguageRoutes = () => {
  return (
    <LanguageWrapper>
      <Routes>
        <Route path="/" element={<><Seo routeKey="home" /><Index /></>} />

        {/* Main pages - all language variants */}
        {createLocalizedRoutes("carInsurance", <AssuranceVoiture />)}
        {createLocalizedRoutes("healthInsurance", <AssuranceSante />)}
        {createLocalizedRoutes("healthArrivant", <AssuranceSante variant="arrivant" />)}
        {createLocalizedRoutes("legalProtection", <ProtectionJuridique />)}
        {createLocalizedRoutes("homeInsurance", <AssuranceMenage />)}
        {createLocalizedRoutes("lifeInsurance", <AssuranceVie />)}
        {createLocalizedRoutes("mortgage", <Hypotheque />)}
        {createLocalizedRoutes("becomeOwner", <DevenirProprietaire />)}
        {createLocalizedRoutes("professionalInsurance", <AssurancePro />)}
        {createLocalizedRoutes("services", <Services />)}
        {createLocalizedRoutes("mobilePackage", <ForfaitMobile />)}
        {createLocalizedRoutes("healthSubsidy", <SubsideAssuranceMaladie />)}
        {createLocalizedRoutes("termination", <Resiliation />)}
        {createLocalizedRoutes("lpp", <AvoirsLpp />)}
        {createLocalizedRoutes("prenatalInsurance", <AssurancePrenatale />)}
        {createLocalizedRoutes("complementaryInsurance", <AssuranceComplementaire />)}

        {/* Blog */}
        <Route path="/blog" element={<><Seo routeKey="blog" /><Blog /></>} />
        <Route path="/blog/:slug" element={<BlogPost />} />

        {/* Hub de comparaison autonome (icônes → tunnels) */}
        <Route path="/comparer" element={<Comparer />} />

        {/* Avis clients (soumission publique) */}
        <Route path="/avis" element={<Avis />} />
        
        {/* Institutional pages - all language variants */}
        {createLocalizedRoutes("privacyPolicy", <PrivacyPolicy />)}
        {createLocalizedRoutes("legalNotice", <LegalNotice />)}
        {createLocalizedRoutes("terms", <TermsOfService />)}
        {createLocalizedRoutes("about", <About />)}
        {createLocalizedRoutes("aboutAlt", <About />)}
        {createLocalizedRoutes("contact", <Contact />)}
        {createLocalizedRoutes("faq", <FAQ />)}
        {createLocalizedRoutes("insurances", <Insurances />)}
        {createLocalizedRoutes("thankYou", <ThankYou />)}
        {createLocalizedRoutes("rendezVous", <RendezVous />)}
        {createLocalizedRoutes("thankYouMortgage", <MerciHypotheque />)}
        {createLocalizedRoutes("thankYouLpp", <MerciLpp />)}
        {createLocalizedRoutes("thankYouPillar3", <MerciPilier3 />)}
        {createLocalizedRoutes("thankYouRealEstate", <MerciEstimation />)}
        {createLocalizedRoutes("thankYouPartner", <MerciPartenaire />)}
        {createLocalizedRoutes("thankYouSubsidy", <MerciSubside />)}
        {createLocalizedRoutes("thankYouTermination", <MerciResiliation />)}
        {createLocalizedRoutes("thankYouPrenatal", <MerciPrenatal />)}
        
        {/* Campagne liée Groupe Mutuel — funnel isolé, mono-assureur, noindex */}
        <Route
          path="/assurance-groupe-mutuel"
          element={<>
            <Seo
              noindex
              title="Assurance maladie & complémentaire — Groupe Mutuel"
              description="Assurance maladie et complémentaire Groupe Mutuel. Optimis, intermédiaire d'assurance lié à Groupe Mutuel."
            />
            <GroupeMutuel />
          </>}
        />

        {/* Landing/Comparator pages - all language variants */}
        {createLocalizedRoutes("healthLanding", <ComparateurSante />)}
        {createLocalizedRoutes("carLanding", <ComparateurVoiture />)}
        {createLocalizedRoutes("homeLanding", <ComparateurMenage />)}
        {createLocalizedRoutes("legalLanding", <ComparateurProtectionJuridique />)}
        {createLocalizedRoutes("subsidyLanding", <ComparateurSubside />)}
        {createLocalizedRoutes("prenatalLanding", <ComparateurPrenatal />)}
        {createLocalizedRoutes("terminationLanding", <ComparateurResiliation />)}
        {createLocalizedRoutes("taxDeclaration", <ComparateurDeclarationImpot />)}
        {createLocalizedRoutes("pillar3Landing", <ComparateurPilier3 />)}
        {createLocalizedRoutes("mortgageLanding", <ComparateurHypotheque />)}
        {createLocalizedRoutes("becomeOwnerLanding", <PlanPremierAchat />)}
        {createLocalizedRoutes("becomeOwnerFunnel", <ComparateurPremierAchat />)}
        {createLocalizedRoutes("businessLanding", <ComparateurProfessionnel />)}
        {createLocalizedRoutes("lppLanding", <ComparateurLpp />)}
        {createLocalizedRoutes("realEstate", <EstimationImmobiliere />)}
        {createLocalizedRoutes("realEstateLanding", <ComparateurEstimation />)}
        {createLocalizedRoutes("partners", <Partenaires />)}
        {createLocalizedRoutes("complementaryLanding", <ComparateurComplementaire />)}

        {/* Legacy comparateur routes - redirect to new URLs */}
        <Route path="/comparateur/sante" element={<Navigate to="../assurance-maladie-landing" replace />} />
        <Route path="/comparateur/voiture" element={<Navigate to="../assurance-voiture-landing" replace />} />
        <Route path="/comparateur/menage" element={<Navigate to="../assurance-menage-landing" replace />} />
        <Route path="/comparateur/protection-juridique" element={<Navigate to="../protection-juridique-landing" replace />} />
        <Route path="/comparateur/subside" element={<Navigate to="../subside-assurance-maladie-demande" replace />} />
        <Route path="/comparateur/resiliation" element={<Navigate to="../resiliation-assurance" replace />} />
        <Route path="/comparateur/pilier-3a" element={<Navigate to="../3eme-pilier-offres" replace />} />
        <Route path="/comparateur/hypotheque" element={<Navigate to="../hypotheque-offres" replace />} />
        <Route path="/comparateur/professionnel" element={<Navigate to="../assurance-entreprise-offres" replace />} />
        <Route path="/comparateur/complementaire" element={<Navigate to="/fr/assurance-complementaire-offres" replace />} />
        
        {/* Legacy routes - redirect to new slugs */}
        <Route path="/politique-confidentialite" element={<Navigate to="../politique-de-confidentialite" replace />} />
        <Route path="/mentions-legales" element={<Navigate to="../legal" replace />} />
        
        <Route path="*" element={<NotFound />} />
      </Routes>
    </LanguageWrapper>
  );
};

// Router-agnostic route tree (shared by the client BrowserRouter and the
// server StaticRouter used for full-body SSG prerender in scripts/prerender.mjs).
export const AppRoutes = () => (
  <>
        <ScrollToTop />
        <Routes>
          {/* Page d'accueil de connexion (choix admin vs courtier) */}
          <Route path="/connexion" element={<PortalLogin />} />
          <Route path="/portail" element={<PortalLogin />} />

          {/* Admin back-office (hors i18n) */}
          <Route path="/admin/*" element={<AdminRouter />} />

          {/* Espace courtier (hors i18n) */}
          <Route path="/partner/*" element={<PartnerRouter />} />

          {/* LP Google Ads — ancienne expérience assurance maladie (form + design legacy), hors i18n, noindex */}
          <Route path="/lp-google" element={<LpGoogleSante />} />

          {/* Root redirect to French (domain: le-comparateur-optimis.ch) */}
          <Route path="/" element={<Navigate to="/fr" replace />} />
          
          {/* Language-prefixed routes */}
          <Route path="/:lang/*" element={<LanguageRoutes />} />
          
          {/* Fallback for old routes without language prefix - redirect to French */}
          <Route path="/assurance-voiture" element={<Navigate to="/fr/assurance-voiture" replace />} />
          <Route path="/assurance-sante" element={<Navigate to="/fr/assurance-sante" replace />} />
          <Route path="/protection-juridique" element={<Navigate to="/fr/protection-juridique" replace />} />
          <Route path="/assurance-menage" element={<Navigate to="/fr/assurance-menage" replace />} />
          <Route path="/assurance-vie" element={<Navigate to="/fr/assurance-vie" replace />} />
          <Route path="/hypotheque" element={<Navigate to="/fr/hypotheque" replace />} />
          <Route path="/finances" element={<Navigate to="/fr/hypotheque" replace />} />
          <Route path="/services" element={<Navigate to="/fr/services" replace />} />
          <Route path="/subside-assurance-maladie" element={<Navigate to="/fr/subside-assurance-maladie" replace />} />
          <Route path="/forfait-mobile" element={<Navigate to="/fr/forfait-mobile" replace />} />
          <Route path="/resiliation" element={<Navigate to="/fr/resiliation" replace />} />
          <Route path="/blog" element={<Navigate to="/fr/blog" replace />} />
          <Route path="/blog/:slug" element={<Navigate to="/fr/blog/:slug" replace />} />
          <Route path="/comparer" element={<Navigate to="/fr/comparer" replace />} />
          
          {/* Institutional pages without language prefix */}
          <Route path="/a-propos" element={<Navigate to="/fr/a-propos" replace />} />
          <Route path="/contactez-nous" element={<Navigate to="/fr/contactez-nous" replace />} />
          <Route path="/qui-sommes-nous" element={<Navigate to="/fr/qui-sommes-nous" replace />} />
          <Route path="/faqs" element={<Navigate to="/fr/faqs" replace />} />
          <Route path="/assurances" element={<Navigate to="/fr/assurances" replace />} />
          <Route path="/assurance-professionnelle" element={<Navigate to="/fr/assurance-professionnelle" replace />} />
          <Route path="/merci" element={<Navigate to="/fr/merci" replace />} />
          <Route path="/politique-de-confidentialite" element={<Navigate to="/fr/politique-de-confidentialite" replace />} />
          <Route path="/legal" element={<Navigate to="/fr/legal" replace />} />
          
          {/* Legacy WordPress URLs without language prefix - SEO redirects */}
          <Route path="/assurance-maladie-landing" element={<Navigate to="/fr/assurance-maladie-landing" replace />} />
          <Route path="/assurance-voiture-landing" element={<Navigate to="/fr/assurance-voiture-landing" replace />} />
          <Route path="/assurance-menage-landing" element={<Navigate to="/fr/assurance-menage-landing" replace />} />
          <Route path="/protection-juridique-landing" element={<Navigate to="/fr/protection-juridique-landing" replace />} />
          <Route path="/subside-assurance-maladie-demande" element={<Navigate to="/fr/subside-assurance-maladie-demande" replace />} />
          <Route path="/resiliation-assurance" element={<Navigate to="/fr/resiliation-assurance" replace />} />
          <Route path="/3eme-pilier-offres" element={<Navigate to="/fr/3eme-pilier-offres" replace />} />
          <Route path="/hypotheque-offres" element={<Navigate to="/fr/hypotheque-offres" replace />} />
          <Route path="/assurance-entreprise-offres" element={<Navigate to="/fr/assurance-entreprise-offres" replace />} />
          
          {/* WordPress landing page slugs (-lp) → redirect to Lovable equivalents */}
          <Route path="/assurance-sante-lp" element={<Navigate to="/fr/assurance-maladie-landing" replace />} />
          <Route path="/assurance-voiture-lp" element={<Navigate to="/fr/assurance-voiture-landing" replace />} />
          <Route path="/assurance-menage-lp" element={<Navigate to="/fr/assurance-menage-landing" replace />} />
          <Route path="/protection-juridique-lp" element={<Navigate to="/fr/protection-juridique-landing" replace />} />
          <Route path="/subside-assurance-maladie-lp" element={<Navigate to="/fr/subside-assurance-maladie-demande" replace />} />
          <Route path="/resiliation-lp" element={<Navigate to="/fr/resiliation-assurance" replace />} />
          <Route path="/3eme-pilier-lp" element={<Navigate to="/fr/3eme-pilier-offres" replace />} />
          <Route path="/hypotheque-lp" element={<Navigate to="/fr/hypotheque-offres" replace />} />
          <Route path="/assurance-entreprise-lp" element={<Navigate to="/fr/assurance-entreprise-offres" replace />} />
          <Route path="/estimation-immobiliere-lp" element={<Navigate to="/fr/estimation-immobiliere-gratuite" replace />} />
          <Route path="/avoirs-lpp-lp" element={<Navigate to="/fr/avoirs-lpp-libre-passage" replace />} />
          
          {/* WordPress /loans page → redirect to hypothèque */}
          <Route path="/loans" element={<Navigate to="/fr/hypotheque" replace />} />

          {/* WordPress blog posts used root slugs (/:slug) → redirect to /fr/blog/:slug */}
          {blogPosts.map(post => (
            <Route key={`legacy-blog-${post.slug}`} path={`/${post.slug}`} element={<Navigate to={`/fr/blog/${post.slug}`} replace />} />
          ))}
          
          {/* Catch-all */}
          <Route path="*" element={<NotFound />} />
        </Routes>
  </>
);

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <Analytics />
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;