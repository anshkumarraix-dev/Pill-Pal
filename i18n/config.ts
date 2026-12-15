import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import type { SupportedLanguage } from '@/types/medicine';

import en from './locales/en.json';
import es from './locales/es.json';
import fr from './locales/fr.json';
import pt from './locales/pt.json';
import hi from './locales/hi.json';
import ar from './locales/ar.json';

export interface LanguageOption {
  code: SupportedLanguage;
  nativeName: string;
  shortCode: string;
  dir: 'ltr' | 'rtl';
  speechLocale: string;
}

export const SUPPORTED_LANGUAGES: readonly LanguageOption[] = [
  { code: 'en', nativeName: 'English', shortCode: 'EN', dir: 'ltr', speechLocale: 'en-US' },
  { code: 'es', nativeName: 'Español', shortCode: 'ES', dir: 'ltr', speechLocale: 'es-ES' },
  { code: 'fr', nativeName: 'Français', shortCode: 'FR', dir: 'ltr', speechLocale: 'fr-FR' },
  { code: 'pt', nativeName: 'Português', shortCode: 'PT', dir: 'ltr', speechLocale: 'pt-BR' },
  { code: 'hi', nativeName: 'हिन्दी', shortCode: 'HI', dir: 'ltr', speechLocale: 'hi-IN' },
  { code: 'ar', nativeName: 'العربية', shortCode: 'AR', dir: 'rtl', speechLocale: 'ar-SA' },
] as const;

export const LANGUAGE_STORAGE_KEY = 'pillpal_language';

const SUPPORTED_CODES = new Set<string>(SUPPORTED_LANGUAGES.map((l) => l.code));

export function normalizeLanguage(raw?: string | null): SupportedLanguage {
  if (!raw) return 'en';
  const base = raw.toLowerCase().split(/[-_]/)[0];
  return SUPPORTED_CODES.has(base) ? (base as SupportedLanguage) : 'en';
}

export function getLanguageMeta(code: SupportedLanguage): LanguageOption {
  return (
    SUPPORTED_LANGUAGES.find((item) => item.code === code) ??
    SUPPORTED_LANGUAGES[0]
  );
}

export function detectBrowserLanguage(): SupportedLanguage {
  if (typeof window === 'undefined') return 'en';
  try {
    const saved = window.localStorage.getItem(LANGUAGE_STORAGE_KEY);
    if (saved && SUPPORTED_CODES.has(saved)) {
      return saved as SupportedLanguage;
    }
  } catch {
    // Ignore storage access errors in restricted browsing contexts.
  }

  const candidates =
    Array.isArray(navigator.languages) && navigator.languages.length > 0
      ? navigator.languages
      : [navigator.language];

  for (const candidate of candidates) {
    const base = candidate?.toLowerCase().split(/[-_]/)[0];
    if (base && SUPPORTED_CODES.has(base)) {
      return base as SupportedLanguage;
    }
  }

  return 'en';
}

export function applyDocumentLanguage(lang: SupportedLanguage): void {
  if (typeof document === 'undefined') return;
  const meta = getLanguageMeta(lang);
  document.documentElement.lang = meta.code;
  document.documentElement.dir = meta.dir;
}

if (!i18n.isInitialized) {
  void i18n.use(initReactI18next).init({
    resources: {
      en: { translation: en },
      es: { translation: es },
      fr: { translation: fr },
      pt: { translation: pt },
      hi: { translation: hi },
      ar: { translation: ar },
    },
    lng: 'en',
    fallbackLng: 'en',
    interpolation: {
      escapeValue: false,
    },
  });
}

export default i18n;
