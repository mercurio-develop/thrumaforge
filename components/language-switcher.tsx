"use client";

import { useTranslation } from "@/lib/i18n";
import { Button } from "./ui/button";
import { Languages } from "lucide-react";
import { cn } from "@/lib/utils";

export function LanguageSwitcher() {
  const { locale, setLocale } = useTranslation();

  return (
    <div className="flex items-center bg-muted/30 rounded-full p-1 border border-border/10">
      <button
        onClick={() => setLocale("en")}
        className={cn(
          "text-[8px] font-black uppercase tracking-widest transition-all px-2.5 py-1.5 rounded-full",
          locale === "en" ? "bg-primary text-primary-foreground shadow-lg" : "text-muted-foreground hover:text-foreground"
        )}
      >
        EN
      </button>
      <button
        onClick={() => setLocale("es")}
        className={cn(
          "text-[8px] font-black uppercase tracking-widest transition-all px-2.5 py-1.5 rounded-full",
          locale === "es" ? "bg-primary text-primary-foreground shadow-lg" : "text-muted-foreground hover:text-foreground"
        )}
      >
        ES
      </button>
    </div>
  );
}
