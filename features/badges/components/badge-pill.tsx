import { cn } from "@/lib/utils";
import { BADGE_MAP } from "@/lib/badges";

interface BadgePillProps {
  name: string;
  onRemove?: () => void;
  className?: string;
}

export function BadgePill({ name, onRemove, className }: BadgePillProps) {
  const def = BADGE_MAP[name];
  const style = def?.tailwind ?? "bg-muted text-muted-foreground border-border/10";

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[9px] font-black uppercase tracking-[0.1em]",
        style,
        className
      )}
      title={def?.description}
    >
      {name}
      {onRemove && (
        <button
          onClick={onRemove}
          className="ml-0.5 opacity-50 hover:opacity-100 transition-opacity leading-none"
          aria-label={`Remove ${name}`}
        >
          ×
        </button>
      )}
    </span>
  );
}
