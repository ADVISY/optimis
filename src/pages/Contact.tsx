import { useTranslation } from "react-i18next";
import Layout from "@/components/layout/Layout";
import { Button } from "@/components/ui/button";
import { Mail, MapPin, MessageCircle } from "lucide-react";
import { WHATSAPP_DISPLAY, whatsappUrl } from "@/lib/contact";


const Contact = () => {
  const { t } = useTranslation();

  const infos = [
    { icon: MessageCircle, label: "Par WhatsApp", value: WHATSAPP_DISPLAY, href: whatsappUrl("Bonjour, j'ai une question.") },
    { icon: Mail, label: "Par email", value: "contact@le-comparateur-optimis.ch", href: "mailto:contact@le-comparateur-optimis.ch" },
    { icon: MapPin, label: "Nos zones", value: "Genève, Vaud, Valais, Zurich, Zug" },
  ];

  return (
    <Layout>
      <section className="container py-16 md:py-20">
        <div className="max-w-2xl mb-12">
          <span className="eyebrow">Toujours joignable</span>
          <h1 className="font-heading text-3xl md:text-4xl font-black mt-4 mb-3">{t('contact.title')}</h1>
          <p className="text-lg text-muted-foreground">{t('contact.description')}</p>
        </div>

        <div className="grid lg:grid-cols-2 gap-10">
          <div className="space-y-4">
            {infos.map((info) => (
              <div key={info.label} className="flex items-center gap-4 rounded-2xl border border-border bg-card p-5 shadow-soft">
                <span className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-xl bg-optimis-mint text-optimis-green">
                  <info.icon className="h-6 w-6" />
                </span>
                <div className="min-w-0">
                  <p className="eyebrow">{info.label}</p>
                  {info.href
                    ? <a href={info.href} {...(info.href.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {})} className="font-heading font-bold text-lg hover:text-optimis-gold break-all">{info.value}</a>
                    : <p className="font-heading font-bold text-lg">{info.value}</p>}
                </div>
              </div>
            ))}
            <div className="rounded-2xl border border-border bg-card p-5 shadow-soft">
              <p className="eyebrow mb-2">{t('contact.hoursTitle')}</p>
              <p className="text-muted-foreground">{t('contact.hoursContent')}</p>
            </div>
          </div>

          <div className="flex flex-col items-start justify-center gap-4 rounded-3xl bg-optimis-green-dark p-7 text-white shadow-card md:p-10">
            <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#25D366]">
              <MessageCircle className="h-7 w-7 text-white" />
            </span>
            <h2 className="font-heading text-2xl font-black md:text-3xl">
              {t("contact.chatTitle", "Une question ? Écrivez-nous sur WhatsApp")}
            </h2>
            <p className="text-white/80 md:text-lg">
              {t("contact.chatText", "Posez votre question par message, on vous répond rapidement. Pas de formulaire à remplir.")}
            </p>
            <Button asChild size="lg" variant="gold">
              <a href={whatsappUrl("Bonjour, j'ai une question.")} target="_blank" rel="noopener noreferrer">
                {t("contact.chatCta", "Discuter sur WhatsApp")}
              </a>
            </Button>
          </div>
        </div>
      </section>
    </Layout>
  );
};

export default Contact;
