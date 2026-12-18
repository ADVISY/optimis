import { ArrowRight } from "lucide-react";
import Layout from "@/components/layout/Layout";
import { Button } from "@/components/ui/button";
import LocalizedLink from "@/components/LocalizedLink";
import { WHATSAPP_DISPLAY, whatsappUrl } from "@/lib/contact";

const solutions = [
  { img: "sante", title: "Assurance maladie", desc: "LAMal et complémentaires. C'est ici qu'on économise le plus.", href: "/assurance-sante", tile: "bg-optimis-mint" },
  { img: "pilier3", title: "3e pilier", desc: "Préparez votre retraite et réduisez vos impôts.", href: "/assurance-vie", tile: "bg-optimis-peach" },
  { img: "voiture", title: "Assurance voiture", desc: "RC, casco et occupants, au meilleur prix.", href: "/assurance-voiture", tile: "bg-optimis-mint" },
  { img: "menage", title: "Ménage & RC", desc: "Dégâts, vol et responsabilité civile.", href: "/assurance-menage", tile: "bg-optimis-sand" },
  { img: "hypotheque", title: "Hypothèque", desc: "Comparez les taux et financez votre bien.", href: "/hypotheque", tile: "bg-optimis-mint" },
  { img: "juridique", title: "Protection juridique", desc: "Privée, circulation et travail.", href: "/protection-juridique", tile: "bg-optimis-peach" },
];

const steps = [
  { n: "1", title: "Vous nous parlez", desc: "Au téléphone ou via un court formulaire, en moins de deux minutes." },
  { n: "2", title: "On compare", desc: "Un conseiller sélectionne les meilleures offres et vous les explique en francs." },
  { n: "3", title: "Vous économisez", desc: "Vous choisissez, on s'occupe des démarches et de la résiliation." },
];

const avis = [
  { t: "J'ai économisé plus de 1'200 CHF sur mon assurance maladie, et tout m'a été expliqué simplement.", n: "Marie L.", c: "Lausanne" },
  { t: "Un conseiller m'a rappelée le jour même avec trois offres claires. Zéro paperasse de mon côté.", n: "Thomas R.", c: "Genève" },
  { t: "Enfin un comparateur clair, sans spam. J'ai trouvé mieux pour mon 3e pilier.", n: "Sophie D.", c: "Fribourg" },
];

const Index = () => {
  return (
    <Layout>
      {/* HERO */}
      <section className="relative overflow-hidden pt-0 md:pt-0 lg:pt-0">
        <div className="container grid lg:grid-cols-2 gap-10 items-center pt-6 pb-10 md:pt-10 md:pb-16">
          <div className="animate-fade-in-up">
            <span className="eyebrow">Comparateur d'assurances indépendant · Suisse</span>
            <h1 className="font-heading text-4xl md:text-5xl lg:text-6xl font-black mt-5 mb-5 max-w-[14ch]">
              L'assurance comparée, et <span className="text-optimis-gold">expliquée simplement.</span>
            </h1>
            <div className="h-[5px] w-28 rounded-full bg-gradient-to-r from-optimis-gold to-transparent mb-7" />
            <p className="text-lg md:text-xl text-muted-foreground max-w-xl mb-8">
              Un conseiller compare les offres des principaux assureurs suisses pour vous, vous dit en francs ce que chacune couvre, et s'occupe de résilier l'ancienne. Vous n'avez qu'à choisir.
            </p>
            <div className="flex flex-wrap gap-4">
              <Button asChild size="lg"><LocalizedLink to="/rendez-vous">Être rappelé gratuitement</LocalizedLink></Button>
              <Button asChild size="lg" variant="white"><LocalizedLink to="/comparer">Comparer maintenant</LocalizedLink></Button>
            </div>
            <p className="mt-7 text-muted-foreground">
              <b className="font-heading text-foreground">+10 000</b> utilisateurs &nbsp;·&nbsp;
              <b className="font-heading text-foreground"> 95 %</b> nous recommandent &nbsp;·&nbsp;
              <b className="font-heading text-foreground"> 100 %</b> gratuit
            </p>
          </div>

          <div className="relative flex justify-center items-center min-h-[420px] animate-fade-in">
            <div className="mascot-sun">
              {/* Opti fait un tour à 360° en boucle, fond transparent.
                  .mov (HEVC + alpha) pour Safari/iOS en premier : Chrome et Firefox
                  ne lisent pas video/quicktime et prennent le .webm (VP9 + alpha). */}
              <video
                poster="/illus/mascotte-optimis-hd.png"
                autoPlay
                muted
                loop
                playsInline
                aria-label="Mascotte Optimis qui tourne sur elle-même"
                className="w-[370px] md:w-[470px] relative z-10 drop-shadow-2xl"
              >
                <source src="/mascot/opti-360.mov" type='video/quicktime; codecs="hvc1"' />
                <source src="/mascot/opti-360.webm" type="video/webm" />
              </video>
            </div>
            <div className="absolute top-4 right-0 md:right-2 z-20 max-w-[230px] bg-card border border-border rounded-2xl rounded-br-md p-4 shadow-card">
              <p className="font-heading font-bold mb-1">Bonjour, moi c'est Opti&nbsp;!</p>
              <p className="text-sm text-muted-foreground">Je vous aide à y voir clair dans vos assurances.</p>
            </div>
          </div>
        </div>
      </section>

      {/* SOLUTIONS */}
      <section className="bg-card border-y border-border">
        <div className="container py-20">
          <div className="max-w-2xl mx-auto text-center mb-14">
            <span className="eyebrow">Nos solutions</span>
            <h2 className="text-3xl md:text-4xl font-black mt-4 mb-3">Tout ce qui compte, comparé pour vous</h2>
            <p className="text-lg text-muted-foreground">Choisissez une branche, un conseiller compare et vous explique chaque offre en francs.</p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {solutions.map((s) => (
              <LocalizedLink key={s.img} to={s.href}
                className="group bg-card rounded-3xl border border-border shadow-card p-7 transition-all duration-300 hover:-translate-y-1.5 hover:shadow-card-hover">
                <div className={`w-[104px] h-[104px] rounded-3xl ${s.tile} grid place-items-center mb-4`}>
                  <img src={`/illus/${s.img}.png`} alt="" className="w-[92px] h-[92px] object-contain transition-transform duration-300 group-hover:scale-110" />
                </div>
                <h3 className="text-xl font-bold mb-1">{s.title}</h3>
                <p className="text-muted-foreground mb-4">{s.desc}</p>
                <span className="font-heading font-bold text-optimis-green inline-flex items-center gap-1.5">Comparer <ArrowRight className="h-4 w-4" /></span>
              </LocalizedLink>
            ))}
          </div>
        </div>
      </section>

      {/* COMPARISON EXAMPLE */}
      <section className="container py-20">
        <div className="grid lg:grid-cols-2 gap-10 items-center">
          <div>
            <span className="eyebrow">Un comparatif clair</span>
            <h2 className="text-3xl md:text-4xl font-black mt-4 mb-4">Deux ou trois offres, pas quarante.</h2>
            <p className="text-lg text-muted-foreground mb-7">Votre conseiller sélectionne les contrats qui correspondent vraiment à vos besoins et à votre budget, et vous dit en francs ce que chacun rembourse.</p>
            <Button asChild size="lg"><LocalizedLink to="/comparer">Recevoir mon comparatif</LocalizedLink></Button>
          </div>
          <div className="bg-card rounded-3xl border border-border shadow-premium p-7">
            <p className="eyebrow mb-5">Votre comparatif · exemple</p>
            <div className="flex items-center justify-between p-4 rounded-2xl border border-optimis-gold bg-optimis-gold/10 mb-2.5">
              <div><p className="font-heading font-bold">Offre A</p><p className="text-sm text-muted-foreground">Franchise 2'500 · modèle médecin</p></div>
              <div className="flex items-center gap-2"><p className="font-heading font-extrabold text-lg">CHF 284</p><span className="text-xs font-bold text-accent-foreground bg-accent px-2 py-0.5 rounded-md">Top</span></div>
            </div>
            <div className="flex items-center justify-between p-4 rounded-2xl border border-border mb-2.5">
              <div><p className="font-heading font-bold">Offre B</p><p className="text-sm text-muted-foreground">Franchise 2'500 · télémédecine</p></div>
              <p className="font-heading font-extrabold text-lg">CHF 312</p>
            </div>
            <div className="flex items-center justify-between p-4 rounded-2xl border border-border">
              <div><p className="font-heading font-bold">Offre C</p><p className="text-sm text-muted-foreground">Franchise 1'500 · libre choix</p></div>
              <p className="font-heading font-extrabold text-lg">CHF 348</p>
            </div>
            <div className="flex items-center justify-between mt-5 pt-5 border-t border-border">
              <span className="text-muted-foreground">Économie estimée sur l'année</span>
              <b className="font-heading text-xl text-optimis-green">CHF 1'480</b>
            </div>
          </div>
        </div>
      </section>

      {/* DARK PANEL */}
      <section className="bg-optimis-ink text-white">
        <div className="container py-20 grid lg:grid-cols-2 gap-12 items-center">
          <div>
            <span className="eyebrow">Pourquoi Optimis</span>
            <h2 className="text-3xl md:text-4xl font-black text-white mt-4 mb-5">L'assurance, <span className="text-optimis-gold">ça se compare.</span></h2>
            <p className="text-white/80 text-lg mb-4">Changer d'assurance ne devrait pas ressembler à un examen. Trop de gens paient trop cher des garanties qu'ils ne comprennent pas, parce que personne n'a pris le temps de les leur expliquer.</p>
            <p className="text-white/80 text-lg">Chez Optimis, un conseiller compare pour vous, vous explique chaque offre en francs, et s'occupe des démarches. Vous décidez sans pression.</p>
            <div className="flex items-center gap-4 mt-7">
              <span className="w-12 h-12 rounded-full bg-optimis-gold text-optimis-ink grid place-items-center font-heading font-extrabold text-lg">O</span>
              <div><p className="font-heading font-bold">L'équipe Optimis</p><p className="text-white/60 text-sm">Comparateur indépendant · Suisse</p></div>
            </div>
          </div>
          <div className="rounded-3xl bg-gradient-to-br from-optimis-peach to-optimis-mint grid place-items-center min-h-[360px]">
            <img src="/illus/mascot-present.png" alt="Mascotte Optimis" className="w-[260px] drop-shadow-2xl" />
          </div>
        </div>
      </section>

      {/* ZERO PAPERASSE */}
      <section className="container py-20 grid lg:grid-cols-2 gap-12 items-center">
        <div>
          <span className="eyebrow">Zéro paperasse</span>
          <h2 className="text-3xl md:text-4xl font-black mt-4 mb-4">L'administratif, sans y passer vos après-midis.</h2>
          <p className="text-lg text-muted-foreground">Résiliation de l'ancien contrat, pièces justificatives, signature : on prépare tout, vous vérifiez et vous signez depuis chez vous.</p>
          <div className="border-l-4 border-optimis-gold pl-5 my-6">
            <b className="font-heading text-2xl block">0 courrier</b>
            <span className="text-muted-foreground">à rédiger ou à envoyer de votre côté</span>
          </div>
          <Button asChild size="lg" variant="white"><LocalizedLink to="/rendez-vous">Voir comment ça marche</LocalizedLink></Button>
        </div>
        <div className="rounded-3xl bg-gradient-to-br from-optimis-mint to-optimis-peach grid place-items-center min-h-[320px] order-first lg:order-last">
          <img src="/illus/mascot-navigate.png" alt="" className="w-[220px] drop-shadow-2xl" />
        </div>
      </section>

      {/* CONTACT */}
      <section className="bg-card border-y border-border">
        <div className="container py-20">
          <div className="max-w-2xl mx-auto text-center mb-12">
            <span className="eyebrow">Toujours joignable</span>
            <h2 className="text-3xl md:text-4xl font-black mt-4">Une question ? On vous répond</h2>
          </div>
          <div className="grid md:grid-cols-3 gap-5">
            <div className="bg-background rounded-3xl border border-border shadow-soft p-7">
              <p className="eyebrow">Sur WhatsApp</p>
              <a href={whatsappUrl()} target="_blank" rel="noopener noreferrer" className="block font-heading font-extrabold text-2xl my-2.5 hover:text-optimis-gold">{WHATSAPP_DISPLAY}</a>
              <p className="text-muted-foreground">Écrivez-nous à tout moment, on vous répond rapidement.</p>
            </div>
            <div className="bg-background rounded-3xl border border-border shadow-soft p-7">
              <p className="eyebrow">Être rappelé</p>
              <p className="font-heading font-extrabold text-2xl my-2.5">Sous 24 h</p>
              <p className="text-muted-foreground">Laissez votre numéro, on vous rappelle au moment que vous choisissez.</p>
            </div>
            <div className="bg-background rounded-3xl border border-border shadow-soft p-7">
              <p className="eyebrow">Par email</p>
              <p className="font-heading font-extrabold text-lg my-2.5 break-all">contact@le-comparateur-optimis.ch</p>
              <p className="text-muted-foreground">Pour envoyer un document ou poser une question à votre rythme.</p>
            </div>
          </div>
        </div>
      </section>

      {/* STEPS */}
      <section className="container py-20">
        <div className="max-w-2xl mx-auto text-center mb-12">
          <span className="eyebrow">Simple et rapide</span>
          <h2 className="text-3xl md:text-4xl font-black mt-4">Comment ça marche</h2>
        </div>
        <div className="grid md:grid-cols-3 gap-6">
          {steps.map((s) => (
            <div key={s.n} className="bg-card rounded-3xl border border-border shadow-soft p-7">
              <div className="w-12 h-12 rounded-2xl bg-optimis-mint text-optimis-green grid place-items-center font-heading font-extrabold text-xl mb-4">{s.n}</div>
              <h3 className="text-xl font-bold mb-1.5">{s.title}</h3>
              <p className="text-muted-foreground">{s.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* TESTIMONIALS */}
      <section className="bg-card border-t border-border">
        <div className="container py-20">
          <div className="max-w-2xl mx-auto text-center mb-12">
            <span className="eyebrow">Ils ont comparé</span>
            <h2 className="text-3xl md:text-4xl font-black mt-4">Ce qu'en disent nos clients</h2>
          </div>
          <div className="grid md:grid-cols-3 gap-5">
            {avis.map((a) => (
              <div key={a.n} className="bg-background rounded-3xl border border-border shadow-soft p-7">
                <div className="text-optimis-gold mb-3 tracking-widest">★★★★★</div>
                <p className="mb-4">"{a.t}"</p>
                <div><b className="font-heading block">{a.n}</b><span className="text-muted-foreground text-sm">{a.c}</span></div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </Layout>
  );
};

export default Index;
