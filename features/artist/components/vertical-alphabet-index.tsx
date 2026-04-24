"use client";

import { useQueryState } from "nuqs";
import { cn } from "@/lib/utils";
import { useMemo, useRef, useEffect } from "react";

interface VerticalAlphabetIndexProps {
  availableLetters: string[];
}

const ALPHABET = ["#", ..."ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("")];

export function VerticalAlphabetIndex({ availableLetters }: VerticalAlphabetIndexProps) {
  const [activeLetter, setLetter] = useQueryState("letter", {
    shallow: false,
    clearOnDefault: true,
  });

  const containerRef = useRef<HTMLDivElement>(null);

  const handleTouch = (e: React.TouchEvent | React.MouseEvent) => {
    const container = containerRef.current;
    if (!container) return;

    let clientY: number;
    if ("touches" in e) {
      clientY = e.touches[0].clientY;
    } else {
      if (e.buttons !== 1) return; // Only if mouse is pressed
      clientY = e.clientY;
    }

    const element = document.elementFromPoint(container.getBoundingClientRect().right - 10, clientY);
    if (element && element instanceof HTMLElement && element.dataset.letter) {
      const letter = element.dataset.letter;
      if (letter !== activeLetter) {
        setLetter(letter === "ALL" ? null : letter);
      }
    }
  };

  return (
    <div 
      ref={containerRef}
      className="hidden md:flex fixed right-1 top-1/2 -translate-y-1/2 z-50 flex-col items-center bg-background/80 backdrop-blur-md rounded-full py-2 px-1 border border-primary/10 shadow-xl lg:right-4 select-none touch-none"
      onMouseMove={handleTouch}
      onTouchMove={handleTouch}
      onTouchStart={handleTouch}
    >
      <button
        data-letter="ALL"
        onClick={() => setLetter(null)}
        className={cn(
          "w-6 h-6 flex items-center justify-center text-[10px] font-black rounded-full transition-all",
          !activeLetter ? "bg-primary text-primary-foreground scale-110" : "text-muted-foreground hover:text-primary"
        )}
      >
        ·
      </button>
      {ALPHABET.map((l) => {
        const isAvailable = availableLetters.includes(l);
        return (
          <button
            key={l}
            data-letter={l}
            onClick={() => setLetter(l)}
            className={cn(
              "w-6 h-5 flex items-center justify-center text-[9px] font-black rounded-full transition-all",
              activeLetter === l 
                ? "text-primary scale-150 drop-shadow-[0_0_8px_rgba(var(--primary),0.5)]" 
                : isAvailable 
                  ? "text-muted-foreground/80 hover:text-primary" 
                  : "text-muted-foreground/20 hover:text-primary/50"
            )}
          >
            {l}
          </button>
        );
      })}
    </div>
  );
}
