"use client";
import { ArrowLeft, Cloud, EyeOff, Layers, Orbit, Plane, Satellite, Scale, Tag, Telescope, View as ViewIcon, type LucideIcon } from "lucide-react";
import { bodyName } from "@/data/bodies";
import { useSimulationStore, type View } from "@/store/useSimulationStore";
import { toggleClean } from "./CleanMode";

const VIEWS: { id: Exclude<View, "body">; label: string; icon: LucideIcon }[] = [
  { id: "oblique", label: "Vesmírný pohled", icon: Telescope },
  { id: "top", label: "Pohled shora", icon: ViewIcon },
  { id: "flyby", label: "Průlet atmosférou", icon: Cloud },
  { id: "plane", label: "Sledovat letadlo", icon: Plane },
  { id: "iss", label: "Stanice ISS", icon: Satellite },
];

const nf = (n: number, d = 0) => n.toLocaleString("cs", { maximumFractionDigits: d, minimumFractionDigits: d });
export function formatAltitude(km: number): [string, string] {
  if (km < 100) return km < 20 ? [nf(Math.max(0, km) * 1000), "m"] : [nf(km, 1), "km"];
  if (km < 10_000) return [nf(km), "km"];
  if (km < 1e6) return [nf(km / 1000, 1), "tis. km"];
  if (km < 1e9) return [nf(km / 1e6, 1), "mil. km"];
  return [nf(km / 1e9, 2), "mld. km"];
}

/** Živý výškoměr. */
export function Altimeter() {
  const km = useSimulationStore((s) => s.altitudeKm);
  const body = useSimulationStore((s) => s.altitudeBody);
  const [n, u] = formatAltitude(km);
  return (
    <div className="glass pointer-events-auto rounded-xl px-3.5 py-2 text-right" aria-label="Výškoměr">
      <div className="text-[11px] text-slate-400">{body === "earth" && km < 3000 ? "Výška nad Zemí" : `Vzdálenost: ${bodyName(body)}`}</div>
      <div className="nums min-w-28 text-lg font-semibold leading-tight">{n} <span className="text-sm font-normal text-slate-300">{u}</span></div>
    </div>
  );
}

function Toggle({ on, onClick, icon: Icon, label }: { on: boolean; onClick: () => void; icon: LucideIcon; label: string }) {
  return (
    <button
      onClick={onClick} aria-pressed={on} title={label} aria-label={label}
      className={`grid size-9 place-items-center rounded-lg transition-colors ${on ? "bg-white/15 text-white" : "text-slate-500 hover:text-slate-200"}`}
    >
      <Icon size={17} />
    </button>
  );
}

export function TopNavigation() {
  const { view, selected, labels, orbits, layers, scale, setView, back, set } = useSimulationStore();
  return (
    <header className="pointer-events-none absolute inset-x-0 top-0 z-20 flex flex-wrap items-start justify-between gap-2 p-3">
      <div className="flex max-w-full flex-wrap items-center gap-2">
        {selected && (
          <button onClick={back} className="glass pointer-events-auto flex h-[46px] items-center gap-2 rounded-xl px-3.5 text-sm font-medium hover:bg-white/10" title="Klávesa Esc">
            <ArrowLeft size={16} /> <span className="hidden sm:inline">Zpět na celou soustavu</span><span className="sm:hidden">Zpět</span>
          </button>
        )}
        <nav className="glass pointer-events-auto flex max-w-full overflow-x-auto rounded-xl p-1" aria-label="Pohledy kamery">
          {VIEWS.map(({ id, label, icon: Icon }) => (
            <button
              key={id} onClick={() => setView(id)} aria-pressed={view === id} title={label} aria-label={label}
              className={`flex h-9 shrink-0 items-center gap-2 rounded-lg px-3 text-[13px] transition-colors ${view === id ? "bg-sol font-semibold text-slate-950" : "text-slate-300 hover:bg-white/10 hover:text-white"}`}
            >
              <Icon size={16} /> <span className="hidden xl:inline">{label}</span>
            </button>
          ))}
        </nav>
        <div className="glass pointer-events-auto flex rounded-xl p-1" role="group" aria-label="Zobrazení">
          <Toggle on={labels} onClick={() => set({ labels: !labels })} icon={Tag} label="Popisky těles" />
          <Toggle on={orbits} onClick={() => set({ orbits: !orbits })} icon={Orbit} label="Oběžné dráhy" />
          <Toggle on={layers} onClick={() => set({ layers: !layers })} icon={Layers} label="Vrstvy atmosféry Země (od 1 000 km výšky)" />
          <button
            onClick={() => set({ scale: scale === "true" ? "overview" : "true" })}
            title="Přepnout měřítko. Vzdálenosti mezi planetami jsou v obou režimech zkrácené."
            className="flex h-9 items-center gap-2 rounded-lg px-2.5 text-[13px] text-slate-300 hover:bg-white/10 hover:text-white"
          >
            <Scale size={16} className={scale === "true" ? "text-sol" : ""} />
            <span className="hidden lg:inline">{scale === "true" ? "Skutečné velikosti" : "Přehledné měřítko"}</span>
          </button>
          <button
            onClick={toggleClean}
            title="Čistý pohled: schová ovládání i vysvětlivky (klávesa H)"
            aria-label="Čistý pohled"
            className="flex h-9 items-center gap-2 rounded-lg px-2.5 text-[13px] text-slate-300 hover:bg-white/10 hover:text-white"
          >
            <EyeOff size={16} /> <span className="hidden 2xl:inline">Čistý pohled</span>
          </button>
        </div>
      </div>
      <Altimeter />
    </header>
  );
}
