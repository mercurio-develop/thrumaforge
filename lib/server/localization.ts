import { cookies } from "next/headers";
import { LOCALE_COOKIE_NAME } from "../session";
import en from "../locales/en.json";
import es from "../locales/es.json";

type Locale = "en" | "es";
const translations = { en, es };

export async function getTranslation() {
  const cookieStore = await cookies();
  const locale = (cookieStore.get(LOCALE_COOKIE_NAME)?.value as Locale) || "en";
  const dict = translations[locale] || translations.en;

  const t = (path: string, variables?: Record<string, string | number>) => {
    const keys = path.split(".");
    let value: any = dict;
    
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

  return { t, locale };
}
