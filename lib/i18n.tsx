"use client";

import React, { createContext, useContext, useState, useEffect } from "react";
import en from "./locales/en.json";
import es from "./locales/es.json";
import { LOCALE_COOKIE_NAME } from "./session";

type Locale = "en" | "es";
const translations = { en, es };

interface LanguageContextType {
  locale: Locale;
  setLocale: (l: Locale) => void;
  t: (path: string, variables?: Record<string, string | number>) => string;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export function LanguageProvider({ children, initialLocale = "en" }: { children: React.ReactNode; initialLocale?: Locale }) {
  const [locale, setLocaleState] = useState<Locale>(initialLocale);

  useEffect(() => {
    const saved = localStorage.getItem("tf_locale") as Locale;
    if (saved && (saved === "en" || saved === "es")) {
      setLocaleState(saved);
    } else {
      const browserLang = navigator.language.split("-")[0];
      if (browserLang === "es") setLocaleState("es");
    }
  }, []);

  const setLocale = (l: Locale) => {
    setLocaleState(l);
    localStorage.setItem("tf_locale", l);
    // Set cookie for server-side
    document.cookie = `${LOCALE_COOKIE_NAME}=${l}; path=/; max-age=${60 * 60 * 24 * 30}`;
  };

  const t = (path: string, variables?: Record<string, string | number>) => {
    const keys = path.split(".");
    let value: any = translations[locale];
    
    for (const key of keys) {
      value = value?.[key];
      if (!value) return path;
    }

    if (typeof value !== "string") return path;

    if (variables) {
      let result = value;
      for (const [vKey, vVal] of Object.entries(variables)) {
        result = result.replace(`{{${vKey}}}`, String(vVal));
      }
      return result;
    }

    return value;
  };

  return (
    <LanguageContext.Provider value={{ locale, setLocale, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useTranslation() {
  const context = useContext(LanguageContext);
  if (!context) throw new Error("useTranslation must be used within LanguageProvider");
  return context;
}
