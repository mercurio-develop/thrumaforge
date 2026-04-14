"use client";

import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Heart, Coffee, Star, ShieldCheck, Crown, ExternalLink } from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";

export function PatronOffering({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
  const [loading, setLoading] = useState<string | null>(null);

  const handleCheckout = async (type: 'offering' | 'tribute') => {
    setLoading(type);
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        body: JSON.stringify({ type })
      });
      const data = await res.json();
      
      if (data.url) {
        window.location.href = data.url;
      } else {
        toast.error(data.error || "The golden vault is currently inaccessible");
      }
    } catch (err) {
      toast.error("A shadow has disrupted the transaction");
    } finally {
      setLoading(null);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-[500px] lg:max-w-[700px] border-amber-500/20 bg-background/40 backdrop-blur-3xl p-0 gap-0 border-none shadow-[0_0_100px_rgba(0,0,0,1)] ring-1 ring-amber-500/20">
        <div className="absolute inset-0 bg-gradient-to-br from-amber-500/5 via-transparent to-amber-500/5 pointer-events-none" />
        
        <div className="p-12 pb-6 flex flex-col items-center text-center gap-6 relative z-10">
          <div className="bg-amber-500/10 text-amber-500 h-24 w-24 rounded-[2rem] shadow-[0_0_40px_rgba(245,158,11,0.2)] flex items-center justify-center rotate-[-5deg] border border-amber-500/20">
            <Heart className={cn("h-12 w-12 fill-current", loading && "animate-pulse")} />
          </div>
          <div className="space-y-2">
            <DialogTitle className="text-5xl font-black tracking-tighter uppercase italic bg-gradient-to-b from-amber-200 to-amber-600 bg-clip-text text-transparent">
              Fuel the Forge
            </DialogTitle>
            <DialogDescription className="text-amber-500/60 uppercase text-xs font-black tracking-[0.4em]">
              Support the Dark Elves & Unlock Ancient Ranks
            </DialogDescription>
          </div>
        </div>

        <div className="p-12 pt-6 flex flex-col gap-6 relative z-10">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* One-time Offering */}
            <button
              onClick={() => handleCheckout('offering')}
              disabled={!!loading}
              className="group flex flex-col gap-4 p-8 rounded-[2.5rem] border border-amber-500/10 bg-muted/20 hover:bg-amber-500/5 hover:border-amber-500/40 transition-all duration-500 text-left disabled:opacity-50"
            >
              <div className="h-12 w-12 rounded-2xl bg-amber-500/10 text-amber-500 flex items-center justify-center border border-amber-500/20 group-hover:scale-110 transition-transform">
                {loading === 'offering' ? <Loader2 className="h-6 w-6 animate-spin" /> : <Coffee className="h-6 w-6" />}
              </div>
              <div className="flex flex-col gap-1">
                <span className="font-black uppercase text-lg tracking-widest text-foreground flex items-center gap-2">
                  Offering
                </span>
                <span className="text-[10px] text-muted-foreground font-bold uppercase tracking-tight opacity-60 italic">
                  One-time Gold Bag
                </span>
              </div>
              <p className="text-[10px] text-muted-foreground leading-relaxed">
                A single tribute to keep the gears of the Thrumaforge turning.
              </p>
            </button>

            {/* Monthly Tribute */}
            <button
              onClick={() => handleCheckout('tribute')}
              disabled={!!loading}
              className="group flex flex-col gap-4 p-8 rounded-[2.5rem] border border-amber-500/10 bg-amber-500/5 hover:bg-amber-500/10 hover:border-amber-500/60 transition-all duration-500 text-left disabled:opacity-50"
            >
              <div className="h-12 w-12 rounded-2xl bg-amber-500/20 text-amber-400 flex items-center justify-center border border-amber-500/40 group-hover:scale-110 transition-transform">
                {loading === 'tribute' ? <Loader2 className="h-6 w-6 animate-spin" /> : <Crown className="h-6 w-6" />}
              </div>
              <div className="flex flex-col gap-1">
                <span className="font-black uppercase text-lg tracking-widest text-foreground flex items-center gap-2">
                  Tribute
                </span>
                <span className="text-[10px] text-amber-500/60 font-black uppercase tracking-widest">
                  Monthly Subscription
                </span>
              </div>
              <p className="text-[10px] text-muted-foreground leading-relaxed">
                Unlock exclusive Patron Ancestries (Dragon, Lich) and golden flair.
              </p>
            </button>
          </div>

          <div className="bg-muted/10 border border-amber-500/5 rounded-3xl p-6 flex flex-col gap-4">
            <h4 className="text-[10px] font-black uppercase tracking-[0.3em] text-amber-500/60 flex items-center gap-2">
              <ShieldCheck className="h-3 w-3" /> Patron Benefits
            </h4>
            <div className="grid grid-cols-2 gap-x-6 gap-y-2">
              <div className="flex items-center gap-2">
                <Star className="h-2.5 w-2.5 text-amber-500/40" />
                <span className="text-[9px] font-bold uppercase tracking-tight text-muted-foreground/80">Mythic Ancestries</span>
              </div>
              <div className="flex items-center gap-2">
                <Star className="h-2.5 w-2.5 text-amber-500/40" />
                <span className="text-[9px] font-bold uppercase tracking-tight text-muted-foreground/80">Golden Name Flair</span>
              </div>
              <div className="flex items-center gap-2">
                <Star className="h-2.5 w-2.5 text-amber-500/40" />
                <span className="text-[9px] font-bold uppercase tracking-tight text-muted-foreground/80">Priority Whispers</span>
              </div>
              <div className="flex items-center gap-2">
                <Star className="h-2.5 w-2.5 text-amber-500/40" />
                <span className="text-[9px] font-bold uppercase tracking-tight text-muted-foreground/80">Archive Insights</span>
              </div>
            </div>
          </div>
        </div>

        <div className="p-8 text-center border-t border-amber-500/5 bg-amber-500/5">
          <p className="text-[9px] font-black uppercase tracking-[0.5em] text-amber-500/40">
            The Dark Elves thank you for your generosity
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
}
