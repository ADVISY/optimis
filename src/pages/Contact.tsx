import { useTranslation } from "react-i18next";
import Layout from "@/components/layout/Layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Phone, Mail, MapPin } from "lucide-react";

const Contact = () => {
  const { t } = useTranslation();

  const infos = [
    { icon: Phone, label: "Par téléphone", value: "+41 78 212 23 60", href: "tel:+41782122360" },
    { icon: Mail, label: "Par email", value: "contact@le-comparateur-optimis.ch", href: "mailto:contact@le-comparateur-optimis.ch" },
    { icon: MapPin, label: "Nos zones", value: "Genève, Vaud, Valais, Zurich, Zug" },
  ];

  return (
    <Layout>
      <section className="container py-16 md:py-20">
        <div className="max-w-2xl mb-12">
          <span className="eyebrow">Un humain, pas un robot</span>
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
                    ? <a href={info.href} className="font-heading font-bold text-lg hover:text-optimis-gold break-all">{info.value}</a>
                    : <p className="font-heading font-bold text-lg">{info.value}</p>}
                </div>
              </div>
            ))}
            <div className="rounded-2xl border border-border bg-card p-5 shadow-soft">
              <p className="eyebrow mb-2">{t('contact.hoursTitle')}</p>
              <p className="text-muted-foreground">{t('contact.hoursContent')}</p>
            </div>
          </div>

          <div className="bg-card p-7 rounded-3xl border border-border shadow-card">
            <h2 className="font-heading text-xl font-bold mb-6">{t('contact.formTitle')}</h2>
            <form className="space-y-4">
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium mb-1 block">{t('forms.fields.firstName')}</label>
                  <Input placeholder={t('forms.placeholders.firstName')} />
                </div>
                <div>
                  <label className="text-sm font-medium mb-1 block">{t('forms.fields.lastName')}</label>
                  <Input placeholder={t('forms.placeholders.lastName')} />
                </div>
              </div>
              <div>
                <label className="text-sm font-medium mb-1 block">{t('forms.fields.email')}</label>
                <Input type="email" placeholder={t('forms.placeholders.email')} />
              </div>
              <div>
                <label className="text-sm font-medium mb-1 block">{t('forms.fields.phone')}</label>
                <Input type="tel" placeholder={t('forms.placeholders.phone')} />
              </div>
              <div>
                <label className="text-sm font-medium mb-1 block">{t('contact.messageLabel')}</label>
                <Textarea placeholder={t('contact.messagePlaceholder')} rows={4} />
              </div>
              <Button type="submit" size="lg" className="w-full">{t('common.send')}</Button>
            </form>
          </div>
        </div>
      </section>
    </Layout>
  );
};

export default Contact;
