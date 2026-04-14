"use client";

import { useState, useTransition, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  Ghost, Swords, Wand2, Music, Shield, User, Lock, Mail,
  Sparkles, ArrowRight, Star, Flame, Scroll, Crown, ChevronLeft,
  BookOpen, ArrowLeft,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { loginHero } from "@/features/user/actions/login";
import { register } from "@/features/user/actions/register";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { Toaster } from "@/components/ui/sonner";
import { RACES } from "@/lib/races";
import { BADGES } from "@/lib/badges";

// ─── Constants ────────────────────────────────────────────────────────────────

const CHARACTER_CLASSES = [
  { name: "Bard",        icon: Music,  color: "bg-pink-500/10 text-pink-500 border-pink-500/20",       description: "Master of melodies and requests.",         perk: "+50% XP from listens" },
  { name: "Paladin",     icon: Shield, color: "bg-blue-500/10 text-blue-500 border-blue-500/20",       description: "Defender of the library standards.",        perk: "+50% XP from tagging" },
  { name: "Necromancer", icon: Ghost,  color: "bg-purple-500/10 text-purple-500 border-purple-500/20", description: "Reviver of forgotten classics.",             perk: "+50% XP from requests" },
  { name: "Rogue",       icon: Swords, color: "bg-slate-500/10 text-slate-500 border-slate-500/20",   description: "Seeker of rare and hidden gems.",            perk: "+50% XP from comments" },
  { name: "Wizard",      icon: Wand2,  color: "bg-amber-500/10 text-amber-500 border-amber-500/20",   description: "Archivist of the highest quality files.",    perk: "Double XP from FLACs" },
  { name: "Warrior",     icon: Flame,  color: "bg-red-500/10 text-red-500 border-red-500/20",         description: "First to charge into new releases.",         perk: "+50% XP from new albums" },
];

const LEVEL_PREVIEWS = [
  { level: 1, title: "Initiate",   xp: 0 },
  { level: 2, title: "Wanderer",   xp: 100 },
  { level: 3, title: "Champion",   xp: 300 },
  { level: 4, title: "Lorekeeper", xp: 700 },
  { level: 5, title: "Legend",     xp: 1500 },
];

type Flow = "main" | "create" | "login";

// ─── Book Transition Hook ─────────────────────────────────────────────────────

function useBookTransition() {
  const [page, setPage] = useState<"choice" | "lore">("choice");
  const [animClass, setAnimClass] = useState<string>("");

  const turnToLore = useCallback(() => {
    setAnimClass("animate-page-turn-out");
    setTimeout(() => {
      setPage("lore");
      setAnimClass("animate-page-turn-in");
    }, 300);
    setTimeout(() => setAnimClass(""), 700);
  }, []);

  const turnToChoice = useCallback(() => {
    setAnimClass("animate-page-turn-back-out");
    setTimeout(() => {
      setPage("choice");
      setAnimClass("animate-page-turn-back-in");
    }, 300);
    setTimeout(() => setAnimClass(""), 700);
  }, []);

  return { page, animClass, turnToLore, turnToChoice };
}

// ─── Lore Page ────────────────────────────────────────────────────────────────

function LorePage({ onBack }: { onBack: () => void }) {
  return (
    <div className="flex flex-col gap-8 max-w-md mx-auto">
      <button
        onClick={onBack}
        className="flex items-center gap-2 text-xs font-black uppercase tracking-widest text-muted-foreground/50 hover:text-muted-foreground transition-colors self-start"
      >
        <ArrowLeft className="h-3 w-3" /> Turn Back
      </button>

      <div className="flex flex-col gap-2">
        <div className="text-xs font-black uppercase tracking-widest text-primary/50">The Tome of the Forge</div>
        <h2 className="text-2xl font-black uppercase tracking-tighter italic leading-tight">
          A Private Vault<br />of Sound
        </h2>
        <p className="text-sm text-muted-foreground leading-relaxed font-medium">
          Thrumaforge is a private music library — a shared dungeon of sound forged for those who know the gate password.
          Only trusted souls may enter. Inside awaits a curated collection of lossless and rare recordings.
        </p>
      </div>

      <div className="flex flex-col gap-3">
        <div className="flex items-center gap-2">
          <Star className="h-3 w-3 text-amber-500/70" />
          <span className="text-xs font-black uppercase tracking-widest text-muted-foreground/60">Forge Your Legend</span>
        </div>
        <p className="text-sm text-muted-foreground/70 font-medium">
          Comment, tag badges, request albums — earn XP and rise through the ranks.
        </p>
        <div className="grid grid-cols-5 gap-2 mt-1">
          {LEVEL_PREVIEWS.map((l) => (
            <div key={l.level} className="flex flex-col items-center gap-1.5">
              <div className={cn(
                "h-7 w-7 rounded-full flex items-center justify-center text-[8px] font-black border",
                l.level === 5
                  ? "bg-amber-500/20 border-amber-500/40 text-amber-500"
                  : "bg-primary/5 border-primary/10 text-primary/50"
              )}>
                {l.level}
              </div>
              <span className="text-[7px] font-black uppercase tracking-widest text-muted-foreground/40 text-center leading-tight">{l.title}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="flex flex-col gap-3">
        <div className="flex items-center gap-2">
          <Scroll className="h-3 w-3 text-muted-foreground/40" />
          <span className="text-xs font-black uppercase tracking-widest text-muted-foreground/60">Brand the Archives</span>
        </div>
        <p className="text-sm text-muted-foreground/70 font-medium">
          Tag albums with arcane badges. Shape what others discover based on your class affinity.
        </p>
        <div className="flex flex-wrap gap-1.5">
          {BADGES.slice(0, 9).map((b) => (
            <span key={b.name} className={cn(
              "inline-flex items-center rounded-full border px-2 py-0.5 text-[8px] font-black uppercase tracking-[0.1em] opacity-70",
              b.tailwind
            )}>
              {b.name}
            </span>
          ))}
        </div>
      </div>

      <div className="flex items-start gap-3 p-4 rounded-2xl bg-amber-500/5 border border-amber-500/10">
        <Crown className="h-4 w-4 text-amber-500/50 shrink-0 mt-0.5" />
        <div className="flex flex-col gap-1">
          <span className="text-xs font-black uppercase tracking-widest text-amber-500/80">Patrons of the Forge</span>
          <span className="text-xs text-muted-foreground/60 font-medium leading-relaxed">
            Support the dungeon and unlock exclusive races — Dragon, Lich, Archmage — plus flair and priority in the archives.
          </span>
        </div>
      </div>
    </div>
  );
}

// ─── Choice Page ──────────────────────────────────────────────────────────────

function ChoicePage({
  flow, setFlow, onShadow, onTurnPage, shadowPending,
}: {
  flow: Flow;
  setFlow: (f: Flow) => void;
  onShadow: () => void;
  onTurnPage: () => void;
  shadowPending: boolean;
}) {
  return (
    <div className="flex flex-col gap-6 max-w-md mx-auto w-full">
      {flow === "main" && (
        <div className="flex flex-col gap-4 animate-in fade-in duration-300">
          {/* Shadow */}
          <button
            onClick={onShadow}
            disabled={shadowPending}
            className="group relative flex items-center gap-5 p-6 rounded-3xl border border-primary/10 bg-muted/20 hover:bg-primary/5 hover:border-primary/30 transition-all duration-300 text-left overflow-hidden"
          >
            <div className="absolute inset-0 bg-gradient-to-r from-primary/0 via-primary/5 to-primary/0 -translate-x-full group-hover:translate-x-full transition-transform duration-1000" />
            <div className="h-14 w-14 rounded-2xl bg-slate-500/10 text-slate-500 border border-slate-500/20 flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform">
              <Ghost className="h-7 w-7" />
            </div>
            <div className="flex flex-col gap-1 flex-1">
              <span className="font-black uppercase text-sm tracking-widest italic">Enter as Shadow</span>
              <span className="text-sm text-muted-foreground font-medium opacity-70">Anonymous. No identity. Read-only access.</span>
            </div>
            <ArrowRight className="h-4 w-4 text-muted-foreground/20 group-hover:text-primary/40 group-hover:translate-x-1 transition-all shrink-0" />
          </button>

          {/* Hero options */}
          <div className="grid grid-cols-2 gap-3">
            <button
              onClick={() => setFlow("create")}
              className="flex flex-col gap-4 p-6 rounded-3xl border border-primary/20 bg-primary/5 hover:bg-primary/10 hover:border-primary/40 transition-all text-left group"
            >
              <div className="h-10 w-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center border border-primary/20 group-hover:scale-110 transition-transform">
                <User className="h-5 w-5" />
              </div>
              <div>
                <div className="font-black uppercase text-xs tracking-widest">Forge a Hero</div>
                <div className="text-xs font-bold text-muted-foreground/50 uppercase mt-0.5">Create account</div>
              </div>
            </button>

            <button
              onClick={() => setFlow("login")}
              className="flex flex-col gap-4 p-6 rounded-3xl border border-primary/10 bg-muted/10 hover:bg-muted/20 hover:border-primary/20 transition-all text-left group"
            >
              <div className="h-10 w-10 rounded-xl bg-muted/20 text-muted-foreground flex items-center justify-center border border-primary/5 group-hover:text-primary group-hover:scale-110 transition-all">
                <Lock className="h-5 w-5" />
              </div>
              <div>
                <div className="font-black uppercase text-xs tracking-widest">Hero's Gate</div>
                <div className="text-xs font-bold text-muted-foreground/50 uppercase mt-0.5">Existing account</div>
              </div>
            </button>
          </div>

          {/* Turn page CTA */}
          <button
            onClick={onTurnPage}
            className="group flex items-center justify-center gap-2 mt-2 py-3 rounded-2xl border border-dashed border-primary/10 hover:border-primary/30 hover:bg-primary/5 transition-all"
          >
            <BookOpen className="h-3.5 w-3.5 text-muted-foreground/30 group-hover:text-primary/50 transition-colors" />
            <span className="text-xs font-black uppercase tracking-widest text-muted-foreground/40 group-hover:text-muted-foreground/70 transition-colors">
              Open the Tome of the Forge
            </span>
          </button>
        </div>
      )}

      {flow === "login" && <LoginFlow onBack={() => setFlow("main")} />}
      {flow === "create" && <CreateFlow onBack={() => setFlow("main")} />}
    </div>
  );
}

// ─── Login Flow ───────────────────────────────────────────────────────────────

function LoginFlow({ onBack }: { onBack: () => void }) {
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword]     = useState("");
  const [pending, startTransition]   = useTransition();
  const router = useRouter();

  function handleLogin() {
    startTransition(async () => {
      try {
        await loginHero(identifier, password);
        router.replace("/");
      } catch (e: any) {
        toast.error(e.message ?? "The gate rejected you");
      }
    });
  }

  return (
    <div className="flex flex-col gap-6 animate-in slide-in-from-right-4 duration-300">
      <button onClick={onBack} className="flex items-center gap-1.5 text-xs font-black uppercase tracking-widest text-muted-foreground/50 hover:text-muted-foreground transition-colors self-start">
        <ChevronLeft className="h-3 w-3" /> Back
      </button>
      <div>
        <h3 className="text-xl font-black uppercase italic tracking-tight">Hero's Gate</h3>
        <p className="text-xs font-black uppercase tracking-widest text-muted-foreground/40 mt-1">Speak your identity</p>
      </div>
      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-2">
          <label className="text-xs font-black uppercase tracking-widest text-muted-foreground/60">Alias or Scroll Address</label>
          <div className="relative">
            <Input placeholder="username or email" value={identifier} onChange={e => setIdentifier(e.target.value)} className="bg-muted/30 border-primary/10 h-12 font-bold" onKeyDown={e => e.key === "Enter" && handleLogin()} />
            <User className="absolute right-3 top-3.5 h-5 w-5 text-muted-foreground/20" />
          </div>
        </div>
        <div className="flex flex-col gap-2">
          <label className="text-xs font-black uppercase tracking-widest text-muted-foreground/60">Arcane Word</label>
          <div className="relative">
            <Input type="password" placeholder="••••••••" value={password} onChange={e => setPassword(e.target.value)} className="bg-muted/30 border-primary/10 h-12 font-bold" onKeyDown={e => e.key === "Enter" && handleLogin()} />
            <Lock className="absolute right-3 top-3.5 h-5 w-5 text-muted-foreground/20" />
          </div>
        </div>
      </div>
      <Button onClick={handleLogin} disabled={!identifier || !password || pending} className="h-12 font-black uppercase tracking-widest rounded-2xl shadow-lg shadow-primary/20">
        {pending ? "Attuning..." : "Enter the Forge"}
      </Button>
      <a href="/reset-password" className="text-center text-xs font-black uppercase tracking-widest text-muted-foreground/40 hover:text-muted-foreground/70 transition-colors">
        Forgot your arcane word?
      </a>
    </div>
  );
}

// ─── Create Flow ──────────────────────────────────────────────────────────────

function CreateFlow({ onBack }: { onBack: () => void }) {
  const [step, setStep]                       = useState(1);
  const [username, setUsername]               = useState("");
  const [email, setEmail]                     = useState("");
  const [password, setPassword]               = useState("");
  const [selectedClass, setSelectedClass]     = useState<string | null>(null);
  const [selectedRace, setSelectedRace]       = useState("Elf");
  const [pending, startTransition]            = useTransition();
  const router = useRouter();
  const freeRaces = RACES.filter(r => !r.patronOnly);

  function handleRegister() {
    startTransition(async () => {
      try {
        await register(username, email, password, selectedRace, selectedClass);
        router.replace("/");
      } catch (e: any) {
        toast.error(e.message ?? "The ritual failed");
      }
    });
  }

  const canNext =
    (step === 1 && !!username.trim() && !!selectedRace) ||
    (step === 2 && !!selectedClass) ||
    (step === 3 && !!email.trim() && password.length >= 8);

  return (
    <div className="flex flex-col gap-5 animate-in slide-in-from-right-4 duration-300">
      {/* Header */}
      <div className="flex items-center justify-between">
        <button onClick={() => step === 1 ? onBack() : setStep(s => s - 1)} className="flex items-center gap-1.5 text-[9px] font-black uppercase tracking-widest text-muted-foreground/40 hover:text-muted-foreground transition-colors">
          <ChevronLeft className="h-3 w-3" /> Back
        </button>
        <div className="flex gap-1.5">
          {[1, 2, 3].map(i => (
            <div key={i} className={cn("h-0.5 w-10 rounded-full transition-all duration-500", step >= i ? "bg-primary" : "bg-muted/40")} />
          ))}
        </div>
      </div>

      <div>
        <h3 className="text-xl font-black uppercase italic tracking-tight">Forge a Hero</h3>
        <p className="text-xs font-black uppercase tracking-widest text-muted-foreground/40 mt-1">
          {step === 1 ? "Name & Ancestry" : step === 2 ? "Your Calling" : "Seal the Arcane Pact"}
        </p>
      </div>

      {/* Step 1 */}
      {step === 1 && (
        <div className="flex flex-col gap-5 animate-in fade-in duration-300">
          <div className="flex flex-col gap-2">
            <label className="text-xs font-black uppercase tracking-widest text-muted-foreground/60">Alias</label>
            <div className="relative">
              <Input placeholder="Your name in the Forge..." value={username} onChange={e => setUsername(e.target.value)} className="bg-muted/30 border-primary/10 h-12 font-bold" />
              <User className="absolute right-3 top-3.5 h-5 w-5 text-muted-foreground/20" />
            </div>
          </div>
          <div className="flex flex-col gap-2">
            <label className="text-xs font-black uppercase tracking-widest text-muted-foreground/60">Ancestry</label>
            <div className="grid grid-cols-3 gap-2">
              {freeRaces.map(race => (
                <button
                  key={race.name}
                  onClick={() => setSelectedRace(race.name)}
                  title={race.flavor}
                  className={cn(
                    "py-2.5 px-2 rounded-xl border text-[9px] font-black uppercase tracking-widest transition-all",
                    selectedRace === race.name
                      ? "bg-primary/10 border-primary/40 text-primary shadow-sm shadow-primary/10"
                      : "bg-muted/10 border-primary/5 hover:bg-muted/20 hover:border-primary/15 text-muted-foreground"
                  )}
                >
                  {race.name}
                </button>
              ))}
            </div>
            {selectedRace && (
              <p className="text-xs text-muted-foreground/50 italic px-0.5">
                {RACES.find(r => r.name === selectedRace)?.flavor}
              </p>
            )}
          </div>
        </div>
      )}

      {/* Step 2 — class picker with arcane scrollbar */}
      {step === 2 && (
        <div className="flex flex-col gap-2 animate-in fade-in duration-300">
          <label className="text-xs font-black uppercase tracking-widest text-muted-foreground/60">Calling</label>
          <div className="flex flex-col gap-2 max-h-64 overflow-y-auto pr-2 arcane-scroll">
            {CHARACTER_CLASSES.map((cls) => {
              const Icon = cls.icon;
              return (
                <button
                  key={cls.name}
                  onClick={() => setSelectedClass(cls.name)}
                  className={cn(
                    "flex items-center gap-3 p-3.5 rounded-2xl border transition-all text-left",
                    selectedClass === cls.name
                      ? "bg-primary/5 border-primary/30 shadow-sm shadow-primary/5"
                      : "bg-muted/10 border-primary/5 hover:border-primary/15 hover:bg-muted/20"
                  )}
                >
                  <div className={cn("h-9 w-9 rounded-lg flex items-center justify-center shrink-0 border", cls.color)}>
                    <Icon className="h-4 w-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-black uppercase text-[10px] tracking-wider">{cls.name}</span>
                      <span className="text-[7px] font-black text-primary/40 uppercase bg-primary/5 px-1.5 py-0.5 rounded-full border border-primary/10 shrink-0 hidden sm:block">{cls.perk}</span>
                    </div>
                    <span className="text-xs text-muted-foreground/60 font-medium">{cls.description}</span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Step 3 */}
      {step === 3 && (
        <div className="flex flex-col gap-4 animate-in fade-in duration-300">
          <div className="flex flex-col gap-2">
            <label className="text-xs font-black uppercase tracking-widest text-muted-foreground/60">Scroll Address</label>
            <div className="relative">
              <Input type="email" placeholder="hero@thrumaforge.com" value={email} onChange={e => setEmail(e.target.value)} className="bg-muted/30 border-primary/10 h-12 font-bold" />
              <Mail className="absolute right-3 top-3.5 h-5 w-5 text-muted-foreground/20" />
            </div>
          </div>
          <div className="flex flex-col gap-2">
            <label className="text-xs font-black uppercase tracking-widest text-muted-foreground/60">Arcane Word (min. 8)</label>
            <div className="relative">
              <Input type="password" placeholder="••••••••" value={password} onChange={e => setPassword(e.target.value)} className="bg-muted/30 border-primary/10 h-12 font-bold" />
              <Lock className="absolute right-3 top-3.5 h-5 w-5 text-muted-foreground/20" />
            </div>
          </div>
          {/* Summary glyph */}
          <div className="flex items-center gap-2.5 p-3 rounded-2xl bg-primary/5 border border-primary/10">
            <Sparkles className="h-3.5 w-3.5 text-primary/40 shrink-0" />
            <span className="text-xs text-muted-foreground/60 font-medium">
              {username} · {selectedRace} {selectedClass}
            </span>
          </div>
        </div>
      )}

      <Button
        onClick={() => step < 3 ? setStep(s => s + 1) : handleRegister()}
        disabled={!canNext || pending}
        className="h-12 font-black uppercase tracking-widest rounded-2xl shadow-lg shadow-primary/20"
      >
        {pending
          ? "Inscribing the runes..."
          : step < 3
            ? "Continue the Ritual"
            : "Seal the Arcane Pact"}
      </Button>
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function IdentityPage() {
  const { page, animClass, turnToLore, turnToChoice } = useBookTransition();
  const [flow, setFlow]            = useState<Flow>("main");
  const [shadowPending, startShadow] = useTransition();
  const router = useRouter();

  function handleShadow() {
    const anonName = `Shadow-${Math.floor(Math.random() * 9000) + 1000}`;
    startShadow(async () => {
      try {
        const res = await fetch("/api/auth/identity", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ username: anonName, characterClass: null, race: null, isAnonymous: true }),
        });
        if (res.ok) router.replace("/");
        else toast.error("The shadows rejected you");
      } catch {
        toast.error("A darkness has fallen");
      }
    });
  }

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-6 relative overflow-hidden">
      {/* Ambient glows */}
      <div className="absolute top-[-20%] left-[-10%] w-[55%] h-[55%] bg-primary/[0.03] rounded-full blur-[140px] pointer-events-none" />
      <div className="absolute bottom-[-20%] right-[-10%] w-[55%] h-[55%] bg-primary/[0.03] rounded-full blur-[140px] pointer-events-none" />

      {/* Centered card */}
      <div className="w-full max-w-md relative z-10">
        {/* Logo */}
        <div className="flex items-center gap-3 mb-10">
          <div className="bg-primary text-primary-foreground h-10 w-10 rounded-2xl shadow-xl shadow-primary/20 rotate-[-5deg] flex items-center justify-center shrink-0">
            <span className="text-xl font-black">ᚦ</span>
          </div>
          <span className="text-xs font-black uppercase tracking-widest text-muted-foreground/50">Thrumaforge</span>
        </div>

        {/* Book container — animates on page turn */}
        <div className={cn("w-full", animClass)} style={{ willChange: "transform, opacity" }}>
          {page === "choice" && (
            <>
              <div className="mb-7">
                <h1 className="text-3xl font-black uppercase tracking-tighter italic">Choose Your Fate</h1>
                <p className="text-sm text-muted-foreground/50 font-black uppercase tracking-widest mt-1">
                  How will you be known in the Forge?
                </p>
              </div>
              <ChoicePage
                flow={flow}
                setFlow={setFlow}
                onShadow={handleShadow}
                onTurnPage={turnToLore}
                shadowPending={shadowPending}
              />
            </>
          )}

          {page === "lore" && <LorePage onBack={turnToChoice} />}
        </div>
      </div>

      <Toaster position="bottom-center" />
    </div>
  );
}
