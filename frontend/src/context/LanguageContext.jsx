import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { translations, LANGUAGES } from '../i18n/translations';

const LanguageContext = createContext(null);
const LANG_STORAGE_KEY = 'aai_lang';

export function LanguageProvider({ children }) {
  const [lang, setLangState] = useState(() => {
    const saved = localStorage.getItem(LANG_STORAGE_KEY);
    return saved && translations[saved] ? saved : 'en';
  });

  const setLanguage = useCallback((code) => {
    if (!translations[code]) return;
    setLangState(code);
    localStorage.setItem(LANG_STORAGE_KEY, code);
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const t = translations[lang] || translations.en;

  const translateCategory = useCallback(
    (catName) => {
      if (!catName) return '';
      return t.categories?.[catName] || catName;
    },
    [t]
  );

  return (
    <LanguageContext.Provider value={{ lang, setLanguage, t, languages: LANGUAGES, translateCategory }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error('useLanguage must be used inside LanguageProvider');
  return ctx;
}
