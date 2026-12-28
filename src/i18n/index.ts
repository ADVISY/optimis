import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import LanguageDetector from 'i18next-browser-languagedetector';

import fr from './locales/fr.json';
import de from './locales/de.json';
import it from './locales/it.json';
import en from './locales/en.json';
import pt from './locales/pt.json';
import tr from './locales/tr.json';
import { pillar3aLimits } from '@/data/pillar3aProducts';
import { siteYear } from '@/lib/siteYear';

export const languages = [
  { code: 'de', name: 'Deutsch', flag: '🇩🇪' },
  { code: 'fr', name: 'Français', flag: '🇫🇷' },
  { code: 'it', name: 'Italiano', flag: '🇮🇹' },
  { code: 'en', name: 'English', flag: '🇬🇧' },
  { code: 'pt', name: 'Português', flag: '🇵🇹' },
  { code: 'tr', name: 'Türkçe', flag: '🇹🇷' },
] as const;

export type LanguageCode = typeof languages[number]['code'];

const resources = {
  fr: { translation: fr },
  de: { translation: de },
  it: { translation: it },
  en: { translation: en },
  pt: { translation: pt },
  tr: { translation: tr },
};

i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources,
    fallbackLng: 'fr',
    supportedLngs: ['fr', 'de', 'it', 'en', 'pt', 'tr'],
    interpolation: {
      escapeValue: false,
      // Année et plafond 3a en cours, utilisables partout via {{year}} et {{max3a}}
      defaultVariables: {
        year: String(siteYear()),
        max3a: String(pillar3aLimits().employed).replace(/\B(?=(\d{3})+$)/g, "'"),
      },
    },
    detection: {
      order: ['path', 'localStorage', 'navigator'],
      lookupFromPathIndex: 0,
      caches: ['localStorage'],
    },
  });

export default i18n;
