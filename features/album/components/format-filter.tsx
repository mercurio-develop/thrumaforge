"use client";

import { useQueryState } from "nuqs";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function FormatFilter() {
  const [format, setFormat] = useQueryState("format", {
    defaultValue: "",
    shallow: false,
    clearOnDefault: true,
  });

  const options = [
    { label: "All", value: "" },
    { label: "FLAC", value: "flac" },
    { label: "MP3", value: "mp3" },
  ];

  return (
    <div className="flex items-center bg-muted/50 p-1 rounded-lg border border-border/50">
      {options.map((option) => {
        const isActive = format === option.value;
        return (
          <Button
            key={option.value}
            variant="ghost"
            size="sm"
            onClick={() => setFormat(option.value || null)}
            className={cn(
              "h-7 px-3 text-[11px] font-bold uppercase tracking-wider transition-all rounded-md",
              isActive 
                ? "bg-background text-foreground shadow-sm hover:bg-background" 
                : "text-muted-foreground hover:text-foreground hover:bg-transparent"
            )}
          >
            {option.label}
          </Button>
        );
      })}
    </div>
  );
}
