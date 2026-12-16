import type { PlanetId } from "@/lib/astro";

export type MoonId = "moon" | "phobos" | "deimos" | "io" | "europa" | "ganymede" | "callisto" | "enceladus" | "titan" | "titania" | "oberon" | "triton";
export type BodyId = "sun" | PlanetId | MoonId;

export const PLANETS: PlanetId[] = ["mercury", "venus", "earth", "mars", "jupiter", "saturn", "uranus", "neptune"];

/** Vykreslovací konfigurace. Jednotka scény: v přehledném měřítku má Země poloměr 100. */
export interface BodyConfig {
  name: string;
  color: string;
  radiusKm: number;
  /** poloměr a střední vzdálenost v přehledném měřítku */
  radius: number;
  orbit: number;
  /** poloměr a vzdálenost při skutečných poměrech velikostí */
  radiusTrue: number;
  orbitTrue: number;
  aKm: number;
  flatten?: number;
  texture: string;
  hi?: boolean;
}

const k = 20 / 6371;
export const PLANET_CFG: Record<PlanetId, BodyConfig> = {
  mercury: { name: "Merkur", color: "#b8a594", radiusKm: 2439.7, radius: 50, orbit: 1300, radiusTrue: 2439.7 * k, orbitTrue: 3000, aKm: 57.9e6, texture: "mercury", hi: true },
  venus: { name: "Venuše", color: "#e8cf98", radiusKm: 6051.8, radius: 92, orbit: 1850, radiusTrue: 6051.8 * k, orbitTrue: 3700, aKm: 108.2e6, texture: "venus", hi: true },
  earth: { name: "Země", color: "#6ea8ff", radiusKm: 6371, radius: 100, orbit: 2600, radiusTrue: 20, orbitTrue: 4400, aKm: 149.6e6, texture: "earth_day", hi: true },
  mars: { name: "Mars", color: "#e07a4c", radiusKm: 3389.5, radius: 66, orbit: 3450, radiusTrue: 3389.5 * k, orbitTrue: 5100, aKm: 227.9e6, texture: "mars", hi: true },
  jupiter: { name: "Jupiter", color: "#e0b58c", radiusKm: 69911, radius: 380, orbit: 5800, radiusTrue: 69911 * k, orbitTrue: 6800, aKm: 778.5e6, flatten: 0.935, texture: "jupiter", hi: true },
  saturn: { name: "Saturn", color: "#ecd5a0", radiusKm: 58232, radius: 310, orbit: 9300, radiusTrue: 58232 * k, orbitTrue: 8900, aKm: 1434e6, flatten: 0.902, texture: "saturn", hi: true },
  uranus: { name: "Uran", color: "#9fe3e6", radiusKm: 25362, radius: 190, orbit: 11900, radiusTrue: 25362 * k, orbitTrue: 10900, aKm: 2871e6, texture: "uranus" },
  neptune: { name: "Neptun", color: "#5b84ff", radiusKm: 24622, radius: 184, orbit: 13900, radiusTrue: 24622 * k, orbitTrue: 12700, aKm: 4495e6, texture: "neptune" },
};

export const SUN_CFG = { name: "Slunce", color: "#ffc45c", radiusKm: 695700, radius: 700, radiusTrue: 695700 * k };

export interface MoonConfig {
  name: string;
  parent: PlanetId;
  color: string;
  radiusKm: number;
  /** poloměr a dráha v násobcích poloměru mateřské planety (dráhy jsou zkrácené, pořadí zachované) */
  size: number;
  dist: number;
  /** oběžná doba ve dnech; záporná = retrográdní */
  period: number;
  phase: number;
  tilt?: number;
  irregular?: [number, number, number];
  texture: string;
}

export const MOON_CFG: Record<MoonId, MoonConfig> = {
  moon: { name: "Měsíc", parent: "earth", color: "#cfd3da", radiusKm: 1737.4, size: 0.2727, dist: 4.2, period: 27.321661, phase: 0, texture: "moon" },
  phobos: { name: "Phobos", parent: "mars", color: "#b39c8b", radiusKm: 11.3, size: 0.04, dist: 2, period: 0.31891, phase: 1, irregular: [1.2, 0.82, 0.98], texture: "phobos" },
  deimos: { name: "Deimos", parent: "mars", color: "#cdb99f", radiusKm: 6.2, size: 0.028, dist: 2.9, period: 1.26244, phase: 3.4, irregular: [1.22, 0.83, 1], texture: "deimos" },
  io: { name: "Io", parent: "jupiter", color: "#e9d25a", radiusKm: 1821.6, size: 0.03, dist: 1.95, period: 1.769138, phase: 0.6, texture: "io" },
  europa: { name: "Europa", parent: "jupiter", color: "#dfcdb6", radiusKm: 1560.8, size: 0.026, dist: 2.45, period: 3.551181, phase: 2.2, texture: "europa" },
  ganymede: { name: "Ganymedes", parent: "jupiter", color: "#b7a898", radiusKm: 2634.1, size: 0.0377, dist: 3.1, period: 7.154553, phase: 4.1, texture: "ganymede" },
  callisto: { name: "Callisto", parent: "jupiter", color: "#92867a", radiusKm: 2410.3, size: 0.0345, dist: 3.9, period: 16.689018, phase: 5.3, texture: "callisto" },
  enceladus: { name: "Enceladus", parent: "saturn", color: "#f2f7fa", radiusKm: 252.1, size: 0.014, dist: 2.75, period: 1.370218, phase: 1.4, texture: "enceladus" },
  titan: { name: "Titan", parent: "saturn", color: "#e8a94c", radiusKm: 2574.7, size: 0.0442, dist: 4, period: 15.945, phase: 3.9, texture: "titan" },
  titania: { name: "Titania", parent: "uranus", color: "#c4b7ac", radiusKm: 788.4, size: 0.034, dist: 3, period: 8.706234, phase: 0.9, texture: "titania" },
  oberon: { name: "Oberon", parent: "uranus", color: "#ab978b", radiusKm: 761.4, size: 0.033, dist: 3.8, period: 13.463234, phase: 3.1, texture: "oberon" },
  triton: { name: "Triton", parent: "neptune", color: "#dccbc4", radiusKm: 1353.4, size: 0.055, dist: 3, period: -5.876854, phase: 2, tilt: 0.4, texture: "triton" },
};
export const MOONS = Object.keys(MOON_CFG) as MoonId[];
export const isMoon = (id: string): id is MoonId => id in MOON_CFG;
export const isPlanet = (id: string): id is PlanetId => id in PLANET_CFG;
export const bodyName = (id: BodyId) => (id === "sun" ? SUN_CFG.name : isMoon(id) ? MOON_CFG[id].name : PLANET_CFG[id].name);
export const bodyColor = (id: BodyId) => (id === "sun" ? SUN_CFG.color : isMoon(id) ? MOON_CFG[id].color : PLANET_CFG[id].color);
export const bodyRadiusKm = (id: BodyId) => (id === "sun" ? SUN_CFG.radiusKm : isMoon(id) ? MOON_CFG[id].radiusKm : PLANET_CFG[id].radiusKm);
