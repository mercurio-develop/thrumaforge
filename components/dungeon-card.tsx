import { cn } from "@/lib/utils";
import { ReactNode } from "react";

interface DungeonCardProps {
  children: ReactNode;
  className?: string;
  variant?: 'default' | 'gold' | 'pink' | 'shadow';
  header?: ReactNode;
  footer?: ReactNode;
}

export function DungeonCard({ 
  children, 
  className, 
  variant = 'default',
  header,
  footer
}: DungeonCardProps) {
  const variants = {
    default: "bg-muted/10 border-primary/5 shadow-xl",
    gold: "bg-amber-500/5 border-amber-500/10 shadow-[0_0_30px_rgba(245,158,11,0.05)]",
    pink: "bg-pink-500/5 border-pink-500/10 shadow-[0_0_30px_rgba(236,72,153,0.05)]",
    shadow: "bg-black/40 border-primary/20 shadow-2xl backdrop-blur-3xl"
  };

  return (
    <div className={cn(
      "rounded-3xl border p-6 backdrop-blur-md transition-all duration-500",
      variants[variant],
      className
    )}>
      {header && (
        <div className="mb-6">
          {header}
        </div>
      )}
      
      <div className="relative z-10">
        {children}
      </div>

      {footer && (
        <div className="mt-6 pt-6 border-t border-white/5">
          {footer}
        </div>
      )}
    </div>
  );
}
