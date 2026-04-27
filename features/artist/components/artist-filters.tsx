"use client";

import { useQueryState } from "nuqs";
import { Search, ChevronDown, ChevronUp, X, RotateCcw, Check, SlidersHorizontal } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { useEffect, useState, useRef } from "react";

interface ArtistFiltersProps {
  availableGenres: string[];
}

export function ArtistFilters({ availableGenres }: ArtistFiltersProps) {
  const [q, setQ] = useQueryState("q", { shallow: false, throttleMs: 500, clearOnDefault: true });
  const [sort, setSort] = useQueryState("sort", { defaultValue: "name_asc", shallow: false, clearOnDefault: true });
  const [genre, setGenre] = useQueryState("genre", { shallow: false, clearOnDefault: true });
  const [format, setFormat] = useQueryState("format", { shallow: false, clearOnDefault: true });
  const [letter, setLetter] = useQueryState("letter", { shallow: false, clearOnDefault: true });

  const [localQ, setLocalQ] = useState(q || "");
  const [isGenreOpen, setIsGenreOpen] = useState(false);
  const [isVisible, setIsVisible] = useState(true);
  const genreRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setLocalQ(q || "");
  }, [q]);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (genreRef.current && !genreRef.current.contains(event.target as Node)) {
        setIsGenreOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const hasFilters = !!(q || genre || format || letter);

  const clearAll = () => {
    setQ(null);
    setGenre(null);
    setFormat(null);
    setLetter(null);
    setLocalQ("");
    setIsGenreOpen(false);
  };

  return (
    <div className={cn(
      "flex flex-col gap-4 mb-10 sticky top-[64px] z-20 bg-background/95 backdrop-blur-xl -mx-4 px-4 border-b border-primary/5 transition-all duration-300",
      isVisible ? "py-4" : "py-2"
    )}>
      <div className="flex flex-wrap items-center gap-4">
        {isVisible && (
          <div className="relative flex-1 min-w-0 w-full group animate-in fade-in duration-300">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground group-focus-within:text-primary transition-colors z-10" />
            <Input
              placeholder="Search a Artist, Album, or Song..."
              value={localQ}
              onChange={(e) => {
                setLocalQ(e.target.value);
                setQ(e.target.value || null);
              }}
              className="pl-11 pr-10 bg-muted/30 border-border/20 focus-visible:ring-primary/20 h-11 text-base md:text-sm font-semibold rounded-full shadow-sm hover:bg-muted/40 transition-all"
            />
            {localQ && (
              <button 
                onClick={() => { setLocalQ(""); setQ(null); }}
                className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-muted-foreground hover:text-foreground transition-colors"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        )}

        <div className={cn("flex flex-wrap items-center gap-3", !isVisible && "w-full justify-between")}>
          {isVisible ? (
            <>
              <div className="flex items-center bg-muted/30 rounded-full p-1 border border-border/20 shrink-0 shadow-sm animate-in fade-in duration-300">
                {[
                  { id: "name_asc", label: "A-Z" },
                  { id: "recent", label: "NEW" },
                  { id: "plays_desc", label: "TOP" }
                ].map((s) => (
                  <Button
                    key={s.id}
                    variant={(sort === s.id || (!sort && s.id === "name_asc")) ? "secondary" : "ghost"}
                    size="sm"
                    onClick={() => setSort(s.id)}
                    className="h-8 px-4 text-[9px] font-black uppercase tracking-[0.2em] rounded-full transition-all"
                  >
                    {s.label}
                  </Button>
                ))}
              </div>

              <div className="relative shrink-0 animate-in fade-in duration-300" ref={genreRef}>
                <Button
                  variant={genre ? "secondary" : "ghost"}
                  size="sm"
                  onClick={() => setIsGenreOpen(!isGenreOpen)}
                  className={cn(
                    "h-10 px-5 gap-2.5 text-[9px] font-black uppercase tracking-[0.2em] bg-muted/30 border border-border/20 rounded-full transition-all shadow-sm",
                    genre && "text-primary bg-primary/5 border-primary/20 shadow-primary/5"
                  )}
                >
                  <span className="truncate max-w-[100px]">{genre || "GENRES"}</span>
                  <ChevronDown className={cn("h-3.5 w-3.5 text-muted-foreground transition-transform duration-300", isGenreOpen && "rotate-180")} />
                </Button>

                {isGenreOpen && (
                  <div className="absolute top-full mt-3 right-0 w-64 bg-card/95 backdrop-blur-2xl border border-primary/10 shadow-[0_30px_60px_rgba(0,0,0,0.4)] rounded-2xl z-[100] overflow-hidden animate-in fade-in zoom-in-95 duration-200 origin-top-right">
                    <div className="max-h-[400px] overflow-y-auto py-4 scrollbar-thin scrollbar-thumb-primary/10">
                      <button
                        onClick={() => { setGenre(null); setIsGenreOpen(false); }}
                        className={cn(
                          "w-full flex items-center justify-between px-6 py-3 text-[10px] font-black uppercase tracking-widest transition-colors text-left",
                          !genre ? "bg-primary/10 text-primary" : "text-muted-foreground hover:bg-muted hover:text-foreground"
                        )}
                      >
                        <span>All Genres</span>
                        {!genre && <Check className="h-4 w-4" />}
                      </button>
                      <div className="h-px bg-border/40 my-2 mx-4" />
                      {availableGenres.map((g) => (
                        <button
                          key={g}
                          onClick={() => { setGenre(g); setIsGenreOpen(false); }}
                          className={cn(
                            "w-full flex items-center justify-between px-6 py-3 text-[10px] font-black uppercase tracking-widest transition-colors text-left",
                            genre === g ? "bg-primary/10 text-primary" : "text-muted-foreground hover:bg-muted hover:text-foreground"
                          )}
                        >
                          <span className="truncate mr-4">{g}</span>
                          {genre === g && <Check className="h-4 w-4" />}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div className="flex items-center bg-muted/30 rounded-full p-1 border border-border/20 shrink-0 shadow-sm animate-in fade-in duration-300">
                <Button
                  variant={!format ? "secondary" : "ghost"}
                  size="sm"
                  onClick={() => setFormat(null)}
                  className="h-8 px-4 text-[9px] font-black uppercase tracking-[0.2em] rounded-full"
                >
                  ALL
                </Button>
                <Button
                  variant={format === "flac" ? "secondary" : "ghost"}
                  size="sm"
                  onClick={() => setFormat("flac")}
                  className={cn(
                    "h-8 px-4 text-[9px] font-black uppercase tracking-[0.2em] rounded-full transition-colors",
                    format === "flac" ? "text-green-600 dark:text-green-400" : "text-muted-foreground"
                  )}
                >
                  FLAC
                </Button>
              </div>

              <Button 
                variant="ghost" 
                size="icon" 
                onClick={() => setIsVisible(false)} 
                className="h-10 w-10 ml-auto shrink-0 rounded-full text-muted-foreground hover:text-primary animate-in fade-in duration-300 bg-muted/20 hover:bg-primary/10"
                title="Hide Filters"
              >
                <ChevronUp className="h-4 w-4" />
              </Button>
            </>
          ) : (
            <>
              {hasFilters ? (
                <div className="flex items-center gap-2 overflow-x-auto scrollbar-none pb-1 animate-in fade-in duration-300">
                  <span className="text-[10px] font-black uppercase tracking-widest text-primary mr-2 opacity-50">Filtered</span>
                  {q && <Badge variant="secondary" className="h-6 px-2 text-[8px] font-black bg-primary/10 text-primary rounded-full">Q: {q}</Badge>}
                  {genre && <Badge variant="secondary" className="h-6 px-2 text-[8px] font-black bg-primary/10 text-primary rounded-full">G: {genre}</Badge>}
                  {format && <Badge variant="secondary" className="h-6 px-2 text-[8px] font-black bg-green-500/10 text-green-600 rounded-full">F: {format}</Badge>}
                  {letter && <Badge variant="secondary" className="h-6 px-2 text-[8px] font-black bg-primary/10 text-primary rounded-full">L: {letter}</Badge>}
                </div>
              ) : (
                <span className="text-[10px] font-black uppercase tracking-widest text-muted-foreground opacity-50 px-2 animate-in fade-in duration-300">
                  Library Filters
                </span>
              )}
              
              <Button 
                variant="outline" 
                size="sm" 
                onClick={() => setIsVisible(true)} 
                className="h-8 px-4 text-[9px] font-black uppercase tracking-[0.2em] rounded-full text-muted-foreground hover:text-primary bg-muted/30 border-border/20 shadow-sm animate-in fade-in duration-300 shrink-0 ml-auto"
              >
                <SlidersHorizontal className="h-3 w-3 mr-2" /> 
                Show Filters
              </Button>
            </>
          )}
        </div>
      </div>

      {isVisible && hasFilters && (
        <div className="flex flex-wrap gap-2.5 items-center animate-in fade-in slide-in-from-top-2 duration-500">
          <Button 
            variant="ghost" 
            size="sm" 
            onClick={clearAll}
            className="h-8 px-3 text-[9px] font-black uppercase tracking-[0.2em] text-muted-foreground hover:text-primary transition-all hover:bg-primary/5 group rounded-full border border-transparent hover:border-primary/10"
          >
            <RotateCcw className="h-3 w-3 mr-2 group-hover:rotate-[-45deg] transition-transform duration-300" />
            CLEAR ALL
          </Button>

          <div className="h-4 w-px bg-border/40 mx-1" />

          {q && (
            <Badge variant="secondary" className="h-8 pl-3 pr-2 gap-2 text-[9px] font-black bg-primary/5 text-primary border-primary/10 rounded-full uppercase tracking-widest">
              <span>QUERY: {q}</span>
              <button onClick={() => {setQ(null); setLocalQ("");}} className="p-1 hover:bg-primary/20 rounded-full transition-colors">
                <X className="h-3.5 w-3.5" />
              </button>
            </Badge>
          )}
          {genre && (
            <Badge variant="secondary" className="h-8 pl-3 pr-2 gap-2 text-[9px] font-black bg-primary/5 text-primary border-primary/10 rounded-full uppercase tracking-widest">
              <span>GENRE: {genre}</span>
              <button onClick={() => setGenre(null)} className="p-1 hover:bg-primary/20 rounded-full transition-colors">
                <X className="h-3.5 w-3.5" />
              </button>
            </Badge>
          )}
          {format && (
            <Badge variant="secondary" className="h-8 pl-3 pr-2 gap-2 text-[9px] font-black bg-green-500/5 text-green-600 dark:text-green-400 border-green-500/10 rounded-full uppercase tracking-widest">
              <span>QUALITY: {format}</span>
              <button onClick={() => setFormat(null)} className="p-1 hover:bg-green-500/10 rounded-full transition-colors">
                <X className="h-3.5 w-3.5" />
              </button>
            </Badge>
          )}
          {letter && (
            <Badge variant="secondary" className="h-8 pl-3 pr-2 gap-2 text-[9px] font-black bg-primary/5 text-primary border-primary/10 rounded-full uppercase tracking-widest">
              <span>INDEX: {letter}</span>
              <button onClick={() => setLetter(null)} className="p-1 hover:bg-primary/20 rounded-full transition-colors">
                <X className="h-3.5 w-3.5" />
              </button>
            </Badge>
          )}
        </div>
      )}
    </div>
  );
}
