export interface BadgeDefinition {
  name: string;
  tailwind: string;
  description: string;
  affinity: string;
}

export const BADGES: BadgeDefinition[] = [
  { name: "Melodic",     tailwind: "bg-pink-500/10 text-pink-600 dark:text-pink-400 border-pink-500/20",       description: "Rich in melody and harmony",        affinity: "Bard" },
  { name: "Euphoric",    tailwind: "bg-pink-500/10 text-pink-600 dark:text-pink-400 border-pink-500/20",       description: "Uplifting, joyful energy",           affinity: "Bard" },
  { name: "Catchy",      tailwind: "bg-pink-500/10 text-pink-600 dark:text-pink-400 border-pink-500/20",       description: "Hooks that won't leave your head",   affinity: "Bard" },
  { name: "Canonical",   tailwind: "bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20",       description: "Essential, defining work",            affinity: "Paladin" },
  { name: "Pristine",    tailwind: "bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20",       description: "Masterfully produced",               affinity: "Paladin" },
  { name: "Timeless",    tailwind: "bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20",       description: "Stands the test of time",            affinity: "Paladin" },
  { name: "Forgotten",   tailwind: "bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/20", description: "Overlooked, deserving revival",    affinity: "Necromancer" },
  { name: "Dark",        tailwind: "bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/20", description: "Heavy, brooding atmosphere",       affinity: "Necromancer" },
  { name: "Haunting",    tailwind: "bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/20", description: "Lingers long after listening",     affinity: "Necromancer" },
  { name: "Hidden Gem",  tailwind: "bg-slate-500/10 text-slate-600 dark:text-slate-300 border-slate-500/20",   description: "Underrated, rarely discussed",       affinity: "Rogue" },
  { name: "Raw",         tailwind: "bg-slate-500/10 text-slate-600 dark:text-slate-300 border-slate-500/20",   description: "Unpolished, authentic energy",       affinity: "Rogue" },
  { name: "Underground", tailwind: "bg-slate-500/10 text-slate-600 dark:text-slate-300 border-slate-500/20",   description: "Outside the mainstream",            affinity: "Rogue" },
  { name: "Hi-Res",      tailwind: "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20",   description: "Exceptional audio fidelity",         affinity: "Wizard" },
  { name: "Technical",   tailwind: "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20",   description: "Complex musicianship",               affinity: "Wizard" },
  { name: "Archival",    tailwind: "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20",   description: "Rare recording, preserved forever",  affinity: "Wizard" },
];

export const BADGE_MAP = Object.fromEntries(BADGES.map(b => [b.name, b]));

export const BADGES_BY_CLASS = BADGES.reduce<Record<string, BadgeDefinition[]>>((acc, b) => {
  (acc[b.affinity] ??= []).push(b);
  return acc;
}, {});

export const CLASS_BADGE_AFFINITIES: Record<string, string[]> = {
  Bard:        ["Melodic", "Euphoric", "Catchy"],
  Paladin:     ["Canonical", "Pristine", "Timeless"],
  Necromancer: ["Forgotten", "Dark", "Haunting"],
  Rogue:       ["Hidden Gem", "Raw", "Underground"],
  Wizard:      ["Hi-Res", "Technical", "Archival"],
};

export const CLASS_FLAVOR: Record<string, string> = {
  Bard:        "melodic and uplifting",
  Paladin:     "canonical and pristine",
  Necromancer: "dark and forgotten",
  Rogue:       "raw and underground",
  Wizard:      "technical and archival",
};
