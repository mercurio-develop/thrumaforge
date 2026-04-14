"use client";

import { useQueryState } from "nuqs";
import { useDebounce } from "use-debounce";
import { useEffect, useState } from "react";
import { Input } from "@/components/ui/input";
import { Search, X } from "lucide-react";
import { Button } from "@/components/ui/button";

export function AlbumSearchInput() {
  const [q, setQ] = useQueryState("q", { defaultValue: "", shallow: false });
  const [local, setLocal] = useState(q);
  const [debounced] = useDebounce(local, 300);

  useEffect(() => {
    setQ(debounced || null);
  }, [debounced, setQ]);

  const clear = () => {
    setLocal("");
    setQ(null);
  };

  return (
    <div className="relative w-full group">
      <div className="absolute left-3 top-1/2 -translate-y-1/2 flex items-center gap-2">
        <Search className="h-4 w-4 text-muted-foreground group-focus-within:text-primary transition-colors" />
      </div>
      <Input
        type="text"
        placeholder="Search for albums or artists..."
        value={local}
        onChange={(e) => setLocal(e.target.value)}
        className="pl-9 pr-10 h-10 bg-muted/50 border-transparent focus-visible:ring-primary/20 focus-visible:bg-background transition-all"
      />
      {local && (
        <Button
          variant="ghost"
          size="icon"
          onClick={clear}
          className="absolute right-1 top-1/2 -translate-y-1/2 h-8 w-8 text-muted-foreground hover:text-foreground hover:bg-transparent"
        >
          <X className="h-4 w-4" />
        </Button>
      )}
    </div>
  );
}
