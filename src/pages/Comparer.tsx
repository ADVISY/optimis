import { ArrowLeft } from "lucide-react";
import { Helmet } from "react-helmet-async";
import LocalizedLink from "@/components/LocalizedLink";
import logo from "@/assets/logo.svg";

// Hub de comparaison autonome (sans header de site ni footer) : une grille
// d'assurances avec les illustrations 3D (kie, détourées), chacune redirigeant
// vers son tunnel de devis. Accessible depuis « Comparer maintenant » / « Mon devis ».

const branches = [
  { img: "sante", title: "Assurance maladie", to: "/assurance-maladie-landing" },
  { img: "voiture", title: "Assurance voiture", to: "/assurance-voiture-landing" },
  { img: "menage", title: "Ménage & RC", to: "/assurance-menage-landing" },
  { img: "juridique", title: "Protection juridique", to: "/protection-juridique-landing" },
  { img: "pilier3", title: "3e pilier", to: "/3eme-pilier-offres" },
  { img: "hypotheque", title: "Hypothèque", to: "/hypotheque-offres" },
  { img: "lpp", title: "LPP / libre passage", to: "/avoirs-lpp-libre-passage" },
  { img: "subside", title: "Subside", to: "/subside-assurance-maladie-demande" },
  { img: "vie", title: "Assurance vie", to: "/assurance-vie" },
  { img: "pro", title: "Entreprise / Pro", to: "/assurance-entreprise-offres" },
  { img: "resiliation", title: "Résiliation", to: "/resiliation-assurance" },
  { img: "estimation", title: "Estimation immo", to: "/estimation-immobiliere-gratuite" },
];

// Tient sur UN écran (mobile et desktop), sans défilement : la page fait 100dvh,
// la grille prend la hauteur restante et les cartes se répartissent dedans.
const Comparer = () => (
  <div className="relative flex h-[100dvh] flex-col overflow-hidden bg-background">
    <Helmet>
      <title>Comparer vos assurances – Optimis</title>
      <meta name="robots" content="noindex" />
    </Helmet>

    {/* Halos de marque */}
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      <div className="absolute -left-24 -top-20 h-80 w-80 rounded-full bg-optimis-green/10 blur-3xl" />
      <div className="absolute right-0 top-1/4 h-72 w-72 rounded-full bg-optimis-gold/10 blur-3xl" />
      <div className="absolute bottom-0 left-1/3 h-72 w-72 rounded-full bg-optimis-green/10 blur-3xl" />
    </div>

    {/* Barre minimale : logo + retour (pas de menu) */}
    <div className="container flex shrink-0 items-center justify-between py-3 md:py-5">
      <LocalizedLink to="/" className="transition-transform hover:scale-105">
        <img src={logo} alt="Optimis" className="h-7 md:h-9" />
      </LocalizedLink>
      <LocalizedLink to="/" className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground transition-colors hover:text-primary md:text-sm">
        <ArrowLeft className="h-4 w-4" />
        Retour au site
      </LocalizedLink>
    </div>

    <main className="container flex min-h-0 flex-1 flex-col pb-4 text-center md:pb-8">
      <div className="shrink-0">
        <div className="hidden md:block"><span className="eyebrow">Comparateur gratuit · sans engagement</span></div>
        <h1 className="mx-auto max-w-2xl font-heading text-2xl font-black md:mt-3 md:text-5xl">
          Que souhaitez-vous comparer ?
        </h1>
        <p className="mx-auto mb-3 mt-1 max-w-xl text-sm text-muted-foreground md:mb-8 md:mt-3 md:text-lg">
          Vos meilleures offres en 2 minutes, gratuitement.
        </p>
      </div>

      <div className="mx-auto grid min-h-0 w-full max-w-5xl flex-1 grid-cols-3 grid-rows-4 gap-2 md:grid-cols-4 md:grid-rows-3 md:gap-4 lg:grid-cols-6 lg:grid-rows-2">
        {branches.map((b) => (
          <LocalizedLink
            key={b.img}
            to={b.to}
            className="group flex min-h-0 flex-col items-center justify-center gap-1 rounded-2xl border border-border bg-card p-2 shadow-soft transition-all duration-300 hover:-translate-y-1 hover:border-optimis-gold/40 hover:shadow-card md:gap-2 md:rounded-3xl md:p-4"
          >
            <span className="flex aspect-square h-[62%] max-h-40 min-h-0 items-center justify-center rounded-2xl bg-optimis-mint p-1.5 md:rounded-3xl md:p-2">
              <img
                src={`/illus/${b.img}.png`}
                alt=""
                className="h-full w-full object-contain transition-transform duration-300 group-hover:scale-110"
              />
            </span>
            <span className="shrink-0 font-heading text-xs font-bold leading-tight text-foreground md:text-base">{b.title}</span>
          </LocalizedLink>
        ))}
      </div>
    </main>
  </div>
);

export default Comparer;
