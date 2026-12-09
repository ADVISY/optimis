import { useTranslation } from "react-i18next";
import Layout from "@/components/layout/Layout";

const About = () => {
  const { t } = useTranslation();

  const sections = [
    { title: t('about.missionTitle'), content: t('about.missionContent') },
    { title: t('about.valuesTitle'), content: t('about.valuesContent') },
    { title: t('about.historyTitle'), content: t('about.historyContent') },
    { title: t('about.teamTitle'), content: t('about.teamContent') },
  ];

  return (
    <Layout>
      <section className="container max-w-3xl py-16 md:py-20">
        <span className="eyebrow">Qui sommes-nous</span>
        <h1 className="font-heading text-3xl md:text-5xl font-black mt-4 mb-10">{t('about.title')}</h1>

        <div className="space-y-10">
          {sections.map((s) => (
            <section key={s.title}>
              <h2 className="font-heading text-2xl font-bold mb-3">{s.title}</h2>
              <p className="text-lg text-muted-foreground leading-relaxed">{s.content}</p>
            </section>
          ))}
        </div>
      </section>
    </Layout>
  );
};

export default About;
