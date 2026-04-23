import type { ArtistSummary } from "../queries/get-artists";

export interface ScrollCache {
  artists: ArtistSummary[];
  offset: number;
  scrollY: number;
  filters: string;
}

const SESSION_KEY = "thrumaforge-scroll-cache";

export function setScrollCache(data: ScrollCache) {
  if (typeof window === "undefined") return;
  try {
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(data));
  } catch (e) {}
}

export function getScrollCache(): ScrollCache | null {
  if (typeof window === "undefined") return null;
  try {
    const saved = sessionStorage.getItem(SESSION_KEY);
    return saved ? JSON.parse(saved) : null;
  } catch (e) {
    return null;
  }
}

export function clearScrollCache() {
  if (typeof window === "undefined") return;
  sessionStorage.removeItem(SESSION_KEY);
}
