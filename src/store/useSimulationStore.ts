import { create } from "zustand";
import type { BodyId } from "@/data/bodies";

export type View = "oblique" | "top" | "body" | "flyby" | "plane" | "iss";
export type ScaleMode = "overview" | "true";
export type Tab = "overview" | "gallery" | "demos";
export type DrawerState = "open" | "collapsed" | "full" | "closed";

export const SPEEDS = [
  { label: "−1 měsíc/s", value: -2_629_800 },
  { label: "Reálný čas", value: 1 },
  { label: "1 hodina/s", value: 3600 },
  { label: "1 den/s", value: 86_400 },
  { label: "1 týden/s", value: 604_800 },
  { label: "1 měsíc/s", value: 2_629_800 },
  { label: "1 rok/s", value: 31_557_600 },
];

interface SimulationState {
  speed: number;
  playing: boolean;
  /** rychlost, ke které se vrátíme po opuštění detailu */
  resumeSpeed: number | null;
  view: View;
  selected: BodyId | null;
  /** zvýší se při každém požadavku na přelet, i na stejný cíl */
  flight: number;
  hovered: string | null;
  labels: boolean;
  orbits: boolean;
  layers: boolean;
  scale: ScaleMode;
  drawer: DrawerState;
  tab: Tab;
  ready: boolean;
  /** titulek po doletu je na obrazovce: kamera odsune planetu doleva a pravítko se schová */
  caption: boolean;
  /** čistý pohled: schová ovládání i vysvětlivky, ukáže je jen po kliknutí na místo */
  clean: boolean;
  /** rozložený pohled na letadlo */
  explode: boolean;
  // zrcadlo simulace pro UI, obnovuje se několikrát za sekundu
  date: number;
  altitudeKm: number;
  altitudeBody: BodyId;

  setSpeed: (v: number) => void;
  togglePlay: () => void;
  select: (id: BodyId) => void;
  setView: (v: "oblique" | "top" | "flyby" | "plane" | "iss") => void;
  back: () => void;
  set: (p: Partial<SimulationState>) => void;
}

/** U detailu tělesa rychlý čas překáží (Země by se točila jednou za sekundu), proto zpomalíme. */
function slowTo(s: SimulationState, max: number) {
  if (Math.abs(s.speed) <= max) return {};
  return { speed: max, resumeSpeed: s.resumeSpeed ?? s.speed };
}
const resume = (s: SimulationState) => (s.resumeSpeed !== null ? { speed: s.resumeSpeed, resumeSpeed: null } : {});

export const useSimulationStore = create<SimulationState>((set) => ({
  speed: 86_400,
  playing: true,
  resumeSpeed: null,
  view: "oblique",
  selected: null,
  flight: 0,
  hovered: null,
  labels: true,
  orbits: true,
  layers: true,
  scale: "overview",
  drawer: "closed",
  tab: "overview",
  ready: false,
  caption: false,
  clean: false,
  explode: false,
  date: 0,
  altitudeKm: 0,
  altitudeBody: "sun",

  setSpeed: (speed) => set({ speed, resumeSpeed: null, playing: true }),
  togglePlay: () => set((s) => ({ playing: !s.playing })),
  select: (id) =>
    set((s) => ({
      selected: id,
      view: "body",
      flight: s.flight + 1,
      drawer: s.clean ? "closed" : s.drawer === "collapsed" ? "collapsed" : "open",
      ...(id === "sun" ? {} : slowTo(s, 3600)),
    })),
  setView: (view) =>
    set((s) =>
      view === "oblique" || view === "top"
        ? { view, selected: null, drawer: "closed", flight: s.flight + 1, explode: false, ...resume(s) }
        : { view, selected: "earth", drawer: "closed", flight: s.flight + 1, explode: false, playing: true, ...slowTo(s, 1) },
    ),
  back: () => set((s) => ({ view: "oblique", selected: null, drawer: "closed", flight: s.flight + 1, explode: false, ...resume(s) })),
  set: (p) => set(p),
}));
