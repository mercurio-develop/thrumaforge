"use client";

// The Front Gate of Thrumaforge
import { useState } from "react";
import { LockKeyhole, ArrowRight } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useTranslation } from "@/lib/i18n";

export default function LoginPage() {
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const { t } = useTranslation();

  async function handleSubmit(e: React.FormEvent) {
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
        window.location.href = "/";
      } else {
        const data = await res.json();
        setError(data.error || "The incantation failed");
      }
    } catch (err) {
      setError("A shadow has fallen over the gate");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-6 relative overflow-hidden font-sans">
      <div className="absolute top-[-20%] left-[-10%] w-[60%] h-[60%] bg-primary/5 rounded-full blur-[120px]" />
      <div className="absolute bottom-[-20%] right-[-10%] w-[60%] h-[60%] bg-primary/5 rounded-full blur-[120px]" />
      
      <div className="w-full max-w-sm space-y-12 relative z-10 animate-in fade-in slide-in-from-bottom-4 duration-1000">
        <div className="flex flex-col items-center gap-6">
          <div className="bg-primary text-primary-foreground h-16 w-16 rounded-[2rem] shadow-2xl shadow-primary/30 rotate-[-5deg] flex items-center justify-center">
            <span className="text-4xl font-black mb-1.5">ᚦ</span>
          </div>
          <div className="text-center space-y-2">
            <h1 className="text-4xl font-black tracking-tighter uppercase italic">{t('login.title')}</h1>
            <p className="text-[10px] font-black uppercase tracking-[0.3em] text-muted-foreground opacity-60 flex items-center justify-center gap-2">
              <LockKeyhole className="h-3 w-3" />
              {t('login.subtitle')}
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="space-y-4">
            <div className="relative">
              <Input
                type="password"
                placeholder={t('login.gate_password')}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoFocus
                className="h-14 text-center tracking-[0.3em] text-xl font-bold bg-muted/30 border-primary/10 rounded-2xl focus-visible:ring-primary/20 transition-all shadow-inner"
              />
            </div>
            
            {error && (
              <p className="text-[10px] font-black uppercase tracking-widest text-destructive text-center animate-shake">{error}</p>
            )}
          </div>
          <Button
            type="submit"
            className="w-full h-14 rounded-full text-[11px] font-black uppercase tracking-[0.2em] shadow-xl shadow-primary/20 transition-all hover:scale-[1.02] active:scale-[0.98]"
            disabled={loading || !password}
          >
            {loading ? t('login.verifying') : (
              <span className="flex items-center gap-2">
                {t('login.access_library')} <ArrowRight className="h-4 w-4" />
              </span>
            )}
          </Button>
        </form>
        
        <p className="text-[9px] font-black uppercase tracking-[0.4em] text-muted-foreground opacity-20 text-center pt-8">
          {t('login.copyright')}
        </p>
      </div>
    </div>
  );
}
