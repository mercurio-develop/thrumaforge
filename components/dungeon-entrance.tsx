"use client";

import { useEffect, useState } from "react";

const BAR_COUNT = 10;
const SPIKE_COUNT = 10;

export function DungeonEntrance() {
  const [phase, setPhase] = useState<"visible" | "lifting" | "gone">("visible");

  useEffect(() => {
    // Short pause so user sees the gate, then it lifts
    const t1 = setTimeout(() => setPhase("lifting"), 400);
    const t2 = setTimeout(() => setPhase("gone"), 1600);
    return () => { clearTimeout(t1); clearTimeout(t2); };
  }, []);

  if (phase === "gone") return null;

  return (
    <div
      aria-hidden
      className={`fixed inset-0 z-[200] pointer-events-none flex flex-col
        transition-transform ease-in-out
        ${phase === "lifting" ? "-translate-y-full duration-[1100ms]" : "translate-y-0 duration-0"}
      `}
    >
      {/* Gate body */}
      <div className="flex-1 bg-[#06040e] relative overflow-hidden flex">

        {/* Vertical bars */}
        {Array.from({ length: BAR_COUNT }).map((_, i) => (
          <div
            key={i}
            className="flex-1 border-x border-amber-900/20"
            style={{ background: i % 2 === 0 ? "rgba(10,6,18,0.8)" : "rgba(6,4,14,0.95)" }}
          />
        ))}

        {/* Horizontal crossbars */}
        {[22, 48, 74].map((pct) => (
          <div
            key={pct}
            className="absolute inset-x-0 h-4 bg-[#0f0a1a] border-y border-amber-900/30"
            style={{ top: `${pct}%` }}
          />
        ))}

        {/* Rivets on crossbars */}
        {[22, 48, 74].map((pct) =>
          Array.from({ length: 6 }).map((_, i) => (
            <div
              key={`${pct}-${i}`}
              className="absolute w-2 h-2 rounded-full bg-amber-900/50 border border-amber-800/30"
              style={{
                top: `calc(${pct}% + 4px)`,
                left: `${10 + i * 16}%`,
              }}
            />
          ))
        )}

        {/* Center inscription */}
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div className="text-center space-y-2 opacity-70">
            <p
              className="text-amber-600 text-xs tracking-[0.5em] uppercase"
              style={{ fontFamily: "var(--font-cinzel)" }}
            >
              ⚔ Enter the Forge ⚔
            </p>
            <div className="flex justify-center gap-1">
              {[1,2,3].map(i => (
                <span key={i} className="w-1 h-1 rounded-full bg-amber-700/60 animate-pulse" style={{ animationDelay: `${i * 0.2}s` }} />
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Spikes at bottom of gate */}
      <div className="flex h-8 bg-transparent">
        {Array.from({ length: SPIKE_COUNT }).map((_, i) => (
          <div key={i} className="flex-1 flex justify-center">
            <div
              className="w-full bg-[#0f0a1a] border-x border-amber-900/20"
              style={{
                clipPath: "polygon(0 0, 100% 0, 50% 100%)",
              }}
            />
          </div>
        ))}
      </div>
    </div>
  );
}
