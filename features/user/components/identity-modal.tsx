"use client";

import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useRouter } from "next/navigation";
import { Ghost, Swords, Wand2, Music, Shield, User, Lock, Mail, Sparkles, ArrowRight, Flame } from "lucide-react";
import { cn } from "@/lib/utils";
import { loginHero } from "../actions/login";
import { register } from "../actions/register";
import { toast } from "sonner";
import { useTranslation } from "@/lib/i18n";

const CHARACTER_CLASSES = [
  { name: "Bard",        icon: Music,  color: "bg-pink-500/10 text-pink-500 border-pink-500/20",       description: "Master of melodies and requests.",        perk: "+50% XP from listens" },
  { name: "Paladin",     icon: Shield, color: "bg-blue-500/10 text-blue-500 border-blue-500/20",       description: "Defender of the library standards.",       perk: "+50% XP from tagging" },
  { name: "Necromancer", icon: Ghost,  color: "bg-purple-500/10 text-purple-500 border-purple-500/20", description: "Reviver of forgotten classics.",            perk: "+50% XP from requests" },
  { name: "Rogue",       icon: Swords, color: "bg-slate-500/10 text-slate-500 border-slate-500/20",   description: "Seeker of rare and hidden gems.",           perk: "+50% XP from comments" },
  { name: "Wizard",      icon: Wand2,  color: "bg-amber-500/10 text-amber-500 border-amber-500/20",   description: "Archivist of the highest quality files.",   perk: "Double XP from FLACs" },
  { name: "Warrior",     icon: Flame,  color: "bg-red-500/10 text-red-500 border-red-500/20",         description: "First to charge into new releases.",        perk: "+50% XP from new albums" },
];

const RACES = ["Elf", "Dwarf", "Human", "Orc", "Vampire", "Fae"];

export function IdentityModal({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
  const [view, setView] = useState<'main' | 'create' | 'login'>('main');
  const [step, setStep] = useState(1);
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [selectedClass, setSelectedClass] = useState<string | null>(null);
  const [selectedRace, setSelectedRace] = useState<string | null>("Elf");
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const { t } = useTranslation();

  const handleRegister = async () => {
    if (!username || !email || !password || !selectedRace) return;
    setLoading(true);
    try {
      await register(username, email, password, selectedRace, selectedClass);
      onClose();
      router.refresh();
    } catch (error: any) {
      toast.error(error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleLogin = async () => {
    if (!username || !password) return;
    setLoading(true);
    try {
      await loginHero(username, password);
      onClose();
      router.refresh();
    } catch (error: any) {
      toast.error(error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleSaveAnonymous = async () => {
    const anonName = `Shadow-${Math.floor(Math.random() * 1000)}`;
    setLoading(true);
    try {
      const res = await fetch("/api/auth/identity", {
        method: "POST",
        body: JSON.stringify({
          username: anonName,
          characterClass: null,
          race: null,
          isAnonymous: true
        })
      });

      if (res.ok) {
        onClose();
        router.refresh();
      }
    } catch (error) {
      console.error("Failed to set identity:", error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-[600px] lg:max-w-[900px] border-primary/20 bg-background/40 backdrop-blur-3xl max-h-[95vh] overflow-y-auto p-0 gap-0 border-none shadow-[0_0_100px_rgba(0,0,0,1)] ring-1 ring-primary/20">
        <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-primary/5 pointer-events-none" />
        
        {view === 'main' && (
          <div className="flex flex-col animate-in fade-in zoom-in-95 duration-700 relative z-10">
            <div className="p-12 pb-8 flex flex-col items-center text-center gap-6">
              <div className="bg-primary/10 text-primary h-24 w-24 rounded-[2rem] shadow-[0_0_40px_rgba(var(--primary),0.2)] flex items-center justify-center rotate-[-5deg] border border-primary/20">
                <Sparkles className="h-12 w-12" />
              </div>
              <div className="space-y-2">
                <DialogTitle className="text-5xl font-black tracking-tighter uppercase italic bg-gradient-to-b from-foreground to-foreground/50 bg-clip-text text-transparent">
                  {t('identity.title')}
                </DialogTitle>
                <DialogDescription className="text-primary/60 uppercase text-xs font-black tracking-[0.4em]">
                  {t('identity.subtitle')}
                </DialogDescription>
              </div>
            </div>

            <div className="p-12 pt-4 flex flex-col gap-6 max-w-3xl mx-auto w-full">
              <button
                onClick={handleSaveAnonymous}
                disabled={loading}
                className="group relative flex items-center gap-8 p-8 rounded-[2.5rem] border border-primary/10 bg-muted/20 hover:bg-primary/5 hover:border-primary/40 transition-all duration-500 text-left overflow-hidden shadow-xl"
              >
                <div className="absolute inset-0 bg-gradient-to-r from-primary/0 via-primary/10 to-primary/0 -translate-x-full group-hover:translate-x-full transition-transform duration-1000" />
                <div className="h-20 w-24 rounded-3xl bg-slate-500/10 text-slate-400 border border-slate-500/20 flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform shadow-inner">
                  <Ghost className="h-10 w-10 group-hover:animate-pulse" />
                </div>
                <div className="flex flex-col gap-2">
                  <span className="font-black uppercase text-xl tracking-widest text-foreground group-hover:text-primary transition-colors italic leading-none">
                    {t('identity.shadow_title')}
                  </span>
                  <span className="text-xs text-muted-foreground font-bold uppercase tracking-widest opacity-60">
                    {t('identity.shadow_desc')}
                  </span>
                </div>
                <ArrowRight className="absolute right-10 h-6 w-6 text-muted-foreground/20 group-hover:text-primary/40 group-hover:translate-x-2 transition-all" />
              </button>

              <div className="grid grid-cols-2 gap-6">
                <button
                  onClick={() => setView('create')}
                  className="flex flex-col gap-5 p-8 rounded-[2.5rem] border border-primary/10 bg-primary/5 hover:bg-primary/10 hover:border-primary/50 transition-all group text-left shadow-lg"
                >
                  <div className="h-14 w-14 rounded-2xl bg-primary/10 text-primary flex items-center justify-center border border-primary/20 shadow-inner group-hover:scale-110 transition-transform">
                    <User className="h-7 w-7" />
                  </div>
                  <div className="flex flex-col gap-1">
                    <span className="font-black uppercase text-sm tracking-[0.2em]">{t('identity.forge_hero')}</span>
                    <span className="text-[10px] font-black text-muted-foreground uppercase opacity-40 tracking-widest">{t('identity.hero_desc')}</span>
                  </div>
                </button>

                <button
                  onClick={() => setView('login')}
                  className="flex flex-col gap-5 p-8 rounded-[2.5rem] border border-primary/10 bg-muted/10 hover:bg-muted/20 hover:border-primary/30 transition-all group text-left shadow-lg"
                >
                  <div className="h-14 w-14 rounded-2xl bg-muted/20 text-muted-foreground flex items-center justify-center border border-primary/5 group-hover:text-primary transition-colors shadow-inner group-hover:scale-110 transition-transform">
                    <Lock className="h-7 w-7" />
                  </div>
                  <div className="flex flex-col gap-1">
                    <span className="font-black uppercase text-sm tracking-[0.2em]">{t('identity.hero_gate')}</span>
                    <span className="text-[10px] font-black text-muted-foreground uppercase opacity-40 tracking-widest">{t('identity.existing_desc')}</span>
                  </div>
                </button>
              </div>
            </div>
            
            <div className="p-8 text-center border-t border-primary/5 bg-muted/20 backdrop-blur-md">
              <p className="text-[10px] font-black uppercase tracking-[0.5em] text-muted-foreground opacity-40">
                {t('identity.footer')}
              </p>
            </div>
          </div>
        )}

        {view === 'create' && (
          <div className="flex flex-col animate-in slide-in-from-right-12 duration-700 relative z-10">
            <div className="p-12 flex items-center justify-between border-b border-primary/5 bg-muted/10">
              <div className="flex flex-col gap-2">
                <DialogTitle className="text-3xl font-black uppercase italic tracking-tight bg-gradient-to-r from-primary to-primary/40 bg-clip-text text-transparent">
                  {t('identity.forge_hero')}
                </DialogTitle>
                <DialogDescription className="text-xs font-black uppercase tracking-[0.3em] text-muted-foreground/60">
                  {t(`identity.step_${step}` as any)}
                </DialogDescription>
              </div>
              <div className="flex gap-2">
                {[1, 2, 3].map(i => (
                  <div key={i} className={cn("h-1.5 w-12 rounded-full transition-all duration-500", step >= i ? "bg-primary shadow-[0_0_10px_rgba(var(--primary),0.5)]" : "bg-muted")} />
                ))}
              </div>
            </div>

            <div className="p-12 min-h-[450px]">
              {step === 1 ? (
                <div className="flex flex-col gap-10 py-2 max-w-2xl mx-auto">
                  <div className="flex flex-col gap-4">
                    <label className="text-xs font-black uppercase tracking-[0.3em] text-primary/60">{t('identity.alias_label')}</label>
                    <div className="relative">
                      <Input
                        placeholder="..."
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        className="bg-muted/20 border-primary/10 h-16 text-2xl font-black rounded-2xl focus-visible:ring-primary/20 pl-6 shadow-inner"
                      />
                      <User className="absolute right-6 top-5 h-6 w-6 text-muted-foreground/20" />
                    </div>
                  </div>

                  <div className="flex flex-col gap-6">
                    <label className="text-xs font-black uppercase tracking-[0.3em] text-primary/60">{t('identity.ancestry_label')}</label>
                    <div className="grid grid-cols-3 gap-4">
                      {RACES.map(race => (
                        <button
                          key={race}
                          onClick={() => setSelectedRace(race)}
                          className={cn(
                            "py-4 rounded-2xl border-2 font-black uppercase tracking-[0.2em] text-xs transition-all duration-300",
                            selectedRace === race
                              ? "bg-primary/10 border-primary shadow-[0_0_20px_rgba(var(--primary),0.1)] text-primary"
                              : "bg-muted/10 border-transparent hover:bg-muted/20 text-muted-foreground/60 hover:text-foreground"
                          )}
                        >
                          {race}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              ) : step === 2 ? (
                <div className="flex flex-col gap-6 py-2">
                  <label className="text-xs font-black uppercase tracking-[0.3em] text-primary/60 text-center mb-4">{t('identity.calling_label')}</label>
                  <div className="grid grid-cols-2 gap-4">
                    {CHARACTER_CLASSES.map((cls) => {
                      const Icon = cls.icon;
                      return (
                        <button
                          key={cls.name}
                          onClick={() => setSelectedClass(cls.name)}
                          className={cn(
                            "flex items-center gap-6 p-6 rounded-[2rem] border-2 transition-all duration-500 text-left group relative overflow-hidden",
                            selectedClass === cls.name
                              ? "bg-primary/5 border-primary shadow-xl"
                              : "bg-muted/5 border-transparent hover:border-primary/20"
                          )}
                        >
                          <div className={cn("h-16 w-16 rounded-2xl flex items-center justify-center shrink-0 shadow-inner border transition-transform duration-500 group-hover:scale-110", cls.color)}>
                            <Icon className="h-8 w-8" />
                          </div>
                          <div className="flex flex-col gap-1 flex-1">
                            <div className="flex items-center justify-between">
                              <span className="font-black uppercase text-base tracking-widest leading-none">{cls.name}</span>
                              <span className="text-[8px] font-black text-primary uppercase tracking-tighter bg-primary/10 px-2 py-1 rounded-full border border-primary/20">{cls.perk}</span>
                            </div>
                            <span className="text-xs text-muted-foreground font-medium leading-tight opacity-80">{cls.description}</span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <div className="flex flex-col gap-10 py-2 max-w-2xl mx-auto">
                  <div className="flex flex-col gap-4">
                    <label className="text-xs font-black uppercase tracking-[0.3em] text-primary/60">{t('identity.email_label')}</label>
                    <div className="relative">
                      <Input
                        type="email"
                        placeholder="hero@thrumaforge.com"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="bg-muted/20 border-primary/10 h-16 text-xl font-black rounded-2xl focus-visible:ring-primary/20 pl-6 shadow-inner"
                      />
                      <Mail className="absolute right-6 top-5 h-6 w-6 text-muted-foreground/20" />
                    </div>
                  </div>
                  <div className="flex flex-col gap-4">
                    <label className="text-xs font-black uppercase tracking-[0.3em] text-primary/60">{t('identity.password_label')}</label>
                    <div className="relative">
                      <Input
                        type="password"
                        placeholder="••••••••"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="bg-muted/20 border-primary/10 h-16 text-xl font-black rounded-2xl focus-visible:ring-primary/20 pl-6 shadow-inner"
                      />
                      <Lock className="absolute right-6 top-5 h-6 w-6 text-muted-foreground/20" />
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div className="p-12 pt-0 flex gap-6">
              <Button 
                variant="ghost" 
                onClick={() => step === 1 ? setView('main') : setStep(prev => prev - 1)} 
                className="uppercase text-xs font-black tracking-widest h-16 px-10 rounded-[1.5rem] border border-primary/10 hover:bg-primary/5 transition-all"
              >
                {t('identity.back')}
              </Button>
              <Button
                onClick={() => step < 3 ? setStep(prev => prev + 1) : handleRegister()}
                disabled={
                  (step === 1 && (!username || !selectedRace)) ||
                  (step === 2 && !selectedClass) ||
                  (step === 3 && (!email || !password)) ||
                  loading
                }
                className="flex-1 h-16 text-sm font-black uppercase tracking-[0.2em] shadow-2xl shadow-primary/20 rounded-[1.5rem] hover:scale-[1.02] active:scale-[0.98] transition-all"
              >
                {loading ? t('identity.verifying') : step < 3 ? t('identity.continue') : t('identity.bind_soul')}
              </Button>
            </div>
          </div>
        )}

        {view === 'login' && (
          <div className="flex flex-col animate-in slide-in-from-left-12 duration-700 relative z-10">
            <div className="p-12 flex flex-col gap-2 border-b border-primary/5 bg-muted/10">
              <DialogTitle className="text-3xl font-black uppercase italic tracking-tight bg-gradient-to-r from-primary to-primary/40 bg-clip-text text-transparent">
                {t('identity.login_title')}
              </DialogTitle>
              <DialogDescription className="text-xs font-black uppercase tracking-[0.3em] text-muted-foreground/60">
                {t('identity.login_subtitle')}
              </DialogDescription>
            </div>

            <div className="p-12 flex flex-col gap-8 max-w-2xl mx-auto w-full">
              <div className="flex flex-col gap-4">
                <label className="text-xs font-black uppercase tracking-[0.3em] text-primary/60">{t('identity.login_alias')}</label>
                <div className="relative">
                  <Input
                    placeholder="..."
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className="bg-muted/20 border-primary/10 h-16 text-xl font-black rounded-2xl focus-visible:ring-primary/20 pl-6 shadow-inner"
                  />
                  <User className="absolute right-6 top-5 h-6 w-6 text-muted-foreground/20" />
                </div>
              </div>
              <div className="flex flex-col gap-4">
                <label className="text-xs font-black uppercase tracking-[0.3em] text-primary/60">{t('identity.login_incantation')}</label>
                <div className="relative">
                  <Input
                    type="password"
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="bg-muted/20 border-primary/10 h-16 text-xl font-black rounded-2xl focus-visible:ring-primary/20 pl-6 shadow-inner"
                  />
                  <Lock className="absolute right-6 top-5 h-6 w-6 text-muted-foreground/20" />
                </div>
              </div>
            </div>

            <div className="p-12 pt-0 flex gap-6">
              <Button 
                variant="ghost" 
                onClick={() => setView('main')} 
                className="uppercase text-xs font-black tracking-widest h-16 px-10 rounded-[1.5rem] border border-primary/10 hover:bg-primary/5 transition-all"
              >
                {t('identity.back')}
              </Button>
              <Button
                onClick={handleLogin}
                disabled={!username || !password || loading}
                className="flex-1 h-16 text-sm font-black uppercase tracking-[0.2em] shadow-2xl shadow-primary/20 rounded-[1.5rem] hover:scale-[1.02] active:scale-[0.98] transition-all"
              >
                {loading ? t('identity.verifying') : t('identity.login_enter')}
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
