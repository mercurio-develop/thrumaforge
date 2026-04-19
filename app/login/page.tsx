"use client";

import { useState } from "react";
import { LockKeyhole, ArrowRight, Dices } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";

const CLASSES = ["Bard", "Paladin", "Oracle", "Seeker", "Archivist", "Champion"] as const;
const RACES = ["Elf", "Human", "Dwarf", "Half-Orc", "Gnome", "Halfling", "Tiefling", "Dragonborn", "Lich"] as const;

function randomFrom<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function LoginContent() {
  const searchParams = useSearchParams();
  const [step, setStep] = useState<"gate" | "identity">(
    searchParams.get("step") === "identity" ? "identity" : "gate"
  );
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [selectedClass, setSelectedClass] = useState("");
  const [selectedRace, setSelectedRace] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleGate(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      if (res.ok) {
        setStep("identity");
      } else {
        setError("Invalid password");
      }
    } catch {
      setError("An error occurred");
    } finally {
      setLoading(false);
    }
  }

  async function handleIdentity(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    const username = name.trim() || `Wanderer-${Math.floor(Math.random() * 9000) + 1000}`;
    const characterClass = selectedClass || randomFrom(CLASSES);
    const race = selectedRace || randomFrom(RACES);
    try {
      const res = await fetch("/api/auth/identity", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, characterClass, race }),
      });
      if (res.ok) {
        window.location.href = "/";
      } else {
        const data = await res.json();
        setError(data.error || "Something went wrong");
      }
    } catch {
      setError("An error occurred");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="w-full max-w-sm space-y-10 relative z-10 animate-in fade-in slide-in-from-bottom-4 duration-1000">
      <div className="flex flex-col items-center gap-6">
        <div className="bg-primary text-primary-foreground h-16 w-16 rounded-[2rem] shadow-2xl shadow-primary/30 rotate-[-5deg] flex items-center justify-center">
          <span className="text-4xl font-black mb-1.5">ᚦ</span>
        </div>
        <div className="text-center space-y-2">
          <h1 className="text-4xl font-black tracking-tighter uppercase italic">Thrumaforge</h1>
          <p className="text-[10px] font-black uppercase tracking-[0.3em] text-muted-foreground opacity-60 flex items-center justify-center gap-2">
            {step === "gate" ? (
              <><LockKeyhole className="h-3 w-3" /> Private Music Library</>
            ) : (
              <>Who walks these halls?</>
            )}
          </p>
          {step === "identity" && (
            <button
              type="button"
              onClick={async () => {
                await fetch("/api/auth/logout", { method: "POST" });
                setStep("gate");
                setPassword("");
              }}
              className="text-[9px] font-black uppercase tracking-widest text-muted-foreground/30 hover:text-muted-foreground transition-colors"
            >
              ← wrong door? reset
            </button>
          )}
        </div>
      </div>

      {step === "gate" ? (
        <form onSubmit={handleGate} className="space-y-6">
          <div className="space-y-3">
            <Input
              type="password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoFocus
              className="h-14 text-center tracking-[0.3em] text-xl font-bold bg-muted/30 border-primary/10 rounded-2xl focus-visible:ring-primary/20 shadow-inner"
            />
            {error && (
              <p className="text-[10px] font-black uppercase tracking-widest text-destructive text-center">{error}</p>
            )}
          </div>
          <Button
            type="submit"
            className="w-full h-14 rounded-full text-[11px] font-black uppercase tracking-[0.2em] shadow-xl shadow-primary/20 transition-all hover:scale-[1.02] active:scale-[0.98]"
            disabled={loading || !password}
          >
            {loading ? "Verifying..." : (
              <span className="flex items-center gap-2">Access Library <ArrowRight className="h-4 w-4" /></span>
            )}
          </Button>
        </form>
      ) : (
        <form onSubmit={handleIdentity} className="space-y-5">
          <div className="space-y-3">
            <Input
              type="text"
              placeholder="Your name (optional — random if blank)"
              value={name}
              onChange={(e) => setName(e.target.value)}
              autoFocus
              className="h-12 bg-muted/30 border-primary/10 rounded-2xl focus-visible:ring-primary/20"
            />

            <div className="space-y-1.5">
              <p className="text-[9px] font-black uppercase tracking-widest text-muted-foreground px-1">
                Class <span className="opacity-50">(optional)</span>
              </p>
              <div className="grid grid-cols-3 gap-1.5">
                {CLASSES.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setSelectedClass(selectedClass === c ? "" : c)}
                    className={`h-9 rounded-xl text-[10px] font-black uppercase tracking-wider transition-all border ${
                      selectedClass === c
                        ? "bg-primary text-primary-foreground border-primary shadow-lg shadow-primary/20"
                        : "bg-muted/20 border-primary/10 text-muted-foreground hover:border-primary/30 hover:text-foreground"
                    }`}
                  >
                    {c}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <p className="text-[9px] font-black uppercase tracking-widest text-muted-foreground px-1">
                Race <span className="opacity-50">(optional)</span>
              </p>
              <div className="grid grid-cols-3 gap-1.5">
                {RACES.map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setSelectedRace(selectedRace === r ? "" : r)}
                    className={`h-9 rounded-xl text-[10px] font-black uppercase tracking-wider transition-all border ${
                      selectedRace === r
                        ? "bg-primary text-primary-foreground border-primary shadow-lg shadow-primary/20"
                        : "bg-muted/20 border-primary/10 text-muted-foreground hover:border-primary/30 hover:text-foreground"
                    }`}
                  >
                    {r}
                  </button>
                ))}
              </div>
            </div>

            {error && (
              <p className="text-[10px] font-black uppercase tracking-widest text-destructive text-center">{error}</p>
            )}
          </div>

          <Button
            type="submit"
            className="w-full h-14 rounded-full text-[11px] font-black uppercase tracking-[0.2em] shadow-xl shadow-primary/20 transition-all hover:scale-[1.02] active:scale-[0.98]"
            disabled={loading}
          >
            {loading ? "Entering..." : (
              <span className="flex items-center gap-2">
                <Dices className="h-4 w-4" />
                {!selectedClass && !selectedRace && !name.trim() ? "Roll & Enter" : "Enter the Forge"}
              </span>
            )}
          </Button>
        </form>
      )}

      <p className="text-[9px] font-black uppercase tracking-[0.4em] text-muted-foreground opacity-20 text-center">
        &copy; 2026 THRUMAFORGE AUDIO
      </p>
    </div>
  );
}

export default function LoginPage() {
  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-6 relative overflow-hidden font-sans">
      <div className="absolute top-[-20%] left-[-10%] w-[60%] h-[60%] bg-primary/5 rounded-full blur-[120px]" />
      <div className="absolute bottom-[-20%] right-[-10%] w-[60%] h-[60%] bg-primary/5 rounded-full blur-[120px]" />
      <Suspense>
        <LoginContent />
      </Suspense>
    </div>
  );
}
