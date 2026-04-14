export interface RaceDefinition {
  name: string;
  flavor: string;
  affinityBadges: string[];
  tailwind: string;
  patronOnly: boolean;
}

export const RACES: RaceDefinition[] = [
  {
    name: "Elf",
    flavor: "Ancient ears that hear what others miss",
    affinityBadges: ["Hidden Gem", "Hi-Res"],
    tailwind: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20",
    patronOnly: false,
  },
  {
    name: "Dwarf",
    flavor: "Forged in stone, endurance above all",
    affinityBadges: ["Raw", "Technical", "Archival"],
    tailwind: "bg-orange-500/10 text-orange-600 dark:text-orange-400 border-orange-500/20",
    patronOnly: false,
  },
  {
    name: "Human",
    flavor: "Versatile wanderers of all sonic realms",
    affinityBadges: [],
    tailwind: "bg-zinc-500/10 text-zinc-600 dark:text-zinc-300 border-zinc-500/20",
    patronOnly: false,
  },
  {
    name: "Orc",
    flavor: "Raw power, loud halls, no apologies",
    affinityBadges: ["Raw", "Dark", "Underground"],
    tailwind: "bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/20",
    patronOnly: false,
  },
  {
    name: "Vampire",
    flavor: "Nocturnal seekers of eternal darkness",
    affinityBadges: ["Haunting", "Forgotten", "Dark"],
    tailwind: "bg-violet-500/10 text-violet-600 dark:text-violet-400 border-violet-500/20",
    patronOnly: false,
  },
  {
    name: "Fae",
    flavor: "Whimsical spirits of melody and light",
    affinityBadges: ["Melodic", "Euphoric", "Catchy"],
    tailwind: "bg-pink-500/10 text-pink-600 dark:text-pink-400 border-pink-500/20",
    patronOnly: false,
  },
  // Patron-exclusive races
  {
    name: "Dragon",
    flavor: "Legendary hoarders of the rarest recordings",
    affinityBadges: ["Archival", "Canonical", "Hi-Res"],
    tailwind: "bg-yellow-500/10 text-yellow-600 dark:text-yellow-400 border-yellow-500/20",
    patronOnly: true,
  },
  {
    name: "Lich",
    flavor: "Undying archivists beyond life and death",
    affinityBadges: ["Forgotten", "Dark", "Haunting", "Archival"],
    tailwind: "bg-slate-500/10 text-slate-400 dark:text-slate-300 border-slate-500/20",
    patronOnly: true,
  },
  {
    name: "Archmage",
    flavor: "Masters of every sonic school known to the realm",
    affinityBadges: ["Technical", "Pristine", "Canonical", "Timeless"],
    tailwind: "bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 border-cyan-500/20",
    patronOnly: true,
  },
];

export const RACE_MAP = Object.fromEntries(RACES.map(r => [r.name, r]));
export const PATRON_RACES = RACES.filter(r => r.patronOnly).map(r => r.name);

// Weight for race badge affinity (class affinities = 1.0, race = 0.5)
export const RACE_AFFINITY_WEIGHT = 0.5;
