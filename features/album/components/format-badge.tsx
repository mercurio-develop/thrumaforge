import { cn } from "@/lib/utils";

const FORMAT_STYLES: Record<string, string> = {
  flac: "bg-green-500/10 text-green-600 dark:text-green-400 border-green-500/20",
  alac: "bg-green-500/10 text-green-600 dark:text-green-400 border-green-500/20",
  wav:  "bg-green-500/10 text-green-600 dark:text-green-400 border-green-500/20",
  wv:   "bg-green-500/10 text-green-600 dark:text-green-400 border-green-500/20",
  ape:  "bg-green-500/10 text-green-600 dark:text-green-400 border-green-500/20",
  mp3:  "bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20",
  aac:  "bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/20",
  m4a:  "bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/20",
  ogg:  "bg-orange-500/10 text-orange-600 dark:text-orange-400 border-orange-500/20",
  opus: "bg-orange-500/10 text-orange-600 dark:text-orange-400 border-orange-500/20",
};

export function FormatBadge({ format, className }: { format: string; className?: string }) {
  const style = FORMAT_STYLES[format.toLowerCase()] ?? "bg-muted text-muted-foreground border-border/10";
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2 py-0.5 text-[9px] font-black uppercase tracking-[0.1em]",
        style,
        className
      )}
    >
      {format.toUpperCase()}
    </span>
  );
}
