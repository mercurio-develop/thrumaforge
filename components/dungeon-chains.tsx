"use client";

const LINK_COUNT = 8;

function ChainLink({ even }: { even: boolean }) {
  return (
    <div
      className={`border-2 border-amber-900/40 rounded-full mx-auto flex-shrink-0
        ${even ? "w-[14px] h-[22px]" : "w-[22px] h-[14px]"}`}
      style={{ marginBlock: "-3px" }}
    />
  );
}

function Chain({ side }: { side: "left" | "right" }) {
  return (
    <div
      aria-hidden
      className="fixed top-0 z-10 flex flex-col items-center pt-16 pointer-events-none"
      style={{
        [side]: "0px",
        animation: `chain-sway ${side === "left" ? "5.5" : "6.2"}s ease-in-out infinite`,
        transformOrigin: "top center",
        opacity: 0.55,
      }}
    >
      {/* Wall anchor ring */}
      <div className="w-5 h-5 rounded-full border-2 border-amber-900/60 bg-[#1a0f05] mb-[-3px]" />

      {/* Chain links */}
      {Array.from({ length: LINK_COUNT }).map((_, i) => (
        <ChainLink key={i} even={i % 2 === 0} />
      ))}

      {/* End weight */}
      <div className="w-4 h-6 bg-amber-900/40 rounded-sm border border-amber-900/50 mt-[-3px]" />
    </div>
  );
}

export function DungeonChains() {
  return (
    <>
      <Chain side="left" />
      <Chain side="right" />
    </>
  );
}
