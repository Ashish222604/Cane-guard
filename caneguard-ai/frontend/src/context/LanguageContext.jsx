import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { LANGUAGE_OPTIONS } from '../config';
import { translate } from '../i18n/translations';

const LanguageContext = createContext(null);

function getStoredLanguage() {
  try {
    const stored = localStorage.getItem('cg-lang');
    return LANGUAGE_OPTIONS.some((option) => option.code === stored) ? stored : 'en';
  } catch {
    return 'en';
  }
}

export function LanguageProvider({ children }) {
  const [language, setLanguageState] = useState(getStoredLanguage);

  useEffect(() => {
    document.documentElement.lang = language;
    try {
      localStorage.setItem('cg-lang', language);
    } catch {
      // Ignore storage failures.
    }
  }, [language]);

  const setLanguage = useCallback((code) => {
    if (LANGUAGE_OPTIONS.some((option) => option.code === code)) {
      setLanguageState(code);
    }
  }, []);

  const t = useCallback(
    (key, fallback) => translate(language, key, fallback),
    [language],
  );

  const value = useMemo(
    () => ({ language, setLanguage, t, options: LANGUAGE_OPTIONS }),
    [language, setLanguage, t],
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) throw new Error('useLanguage must be used inside LanguageProvider');
  return context;
}
