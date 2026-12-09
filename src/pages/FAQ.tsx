import { useTranslation } from "react-i18next";
import { Helmet } from "react-helmet-async";
import Layout from "@/components/layout/Layout";
import { buildFaqSchema } from "@/lib/seo";
import {
  Accordion, AccordionContent, AccordionItem, AccordionTrigger,
} from "@/components/ui/accordion";

const FAQ = () => {
  const { t } = useTranslation();

  const faqItems = [
    { question: t('faq.q1'), answer: t('faq.a1') },
    { question: t('faq.q2'), answer: t('faq.a2') },
    { question: t('faq.q3'), answer: t('faq.a3') },
    { question: t('faq.q4'), answer: t('faq.a4') },
    { question: t('faq.q5'), answer: t('faq.a5') },
    { question: t('faq.q6'), answer: t('faq.a6') },
    { question: t('faq.q7'), answer: t('faq.a7') },
    { question: t('faq.q8'), answer: t('faq.a8') },
  ];

  const faqSchema = buildFaqSchema(faqItems);

  return (
    <Layout>
      <Helmet>
        <script type="application/ld+json">{JSON.stringify(faqSchema)}</script>
      </Helmet>
      <section className="container py-16 md:py-20">
        <div className="max-w-2xl mx-auto text-center mb-12">
          <span className="eyebrow">Questions fréquentes</span>
          <h1 className="font-heading text-3xl md:text-4xl font-black mt-4 mb-3">{t('faq.title')}</h1>
          <p className="text-lg text-muted-foreground">{t('faq.subtitle')}</p>
        </div>

        <div className="max-w-3xl mx-auto">
          <Accordion type="single" collapsible className="space-y-3">
            {faqItems.map((item, index) => (
              <AccordionItem key={index} value={`item-${index}`} className="border border-border rounded-2xl bg-card px-5 shadow-soft">
                <AccordionTrigger className="text-left font-heading font-semibold hover:no-underline py-5">
                  {item.question}
                </AccordionTrigger>
                <AccordionContent className="text-muted-foreground pb-5">
                  {item.answer}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>
      </section>
    </Layout>
  );
};

export default FAQ;
