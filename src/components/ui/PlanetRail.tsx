"use client";
import { MOON_CFG, PLANETS, bodyColor, bodyName, isMoon, type BodyId } from "@/data/bodies";
import { useSimulationStore } from "@/store/useSimulationStore";

const ITEMS: BodyId[] = ["sun", ...PLANETS];
const SIZE: Partial<Record<BodyId, number>> = { sun: 20, mercury: 7, venus: 10, earth: 10, mars: 8, jupiter: 17, saturn: 15, uranus: 13, neptune: 13 };

/** Rychlý výběr tělesa; na mobilu vodorovný pás nad ovládáním času. */
export function PlanetRail() {
  const selected = useSimulationStore((s) => s.selected);
  const drawer = useSimulationStore((s) => s.drawer);
  const select = useSimulationStore((s) => s.select);
  const current = selected && isMoon(selected) ? MOON_CFG[selected].parent : selected;
  return (
    <nav
      aria-label="Výběr tělesa"
      className={`absolute z-10 flex gap-0.5 overflow-x-auto max-md:inset-x-3 max-md:bottom-[118px] md:left-3 md:top-1/2 md:-translate-y-1/2 md:flex-col md:rounded-xl md:bg-slate-950/45 md:p-1 ${drawer === "open" ? "max-md:hidden" : ""}`}
    >
      {ITEMS.map((id) => (
        <button
          key={id} onClick={() => select(id)} aria-pressed={current === id}
          className={`group flex h-9 shrink-0 items-center gap-2 rounded-lg px-2 text-[13px] transition-colors ${current === id ? "bg-white/15 font-semibold text-white" : "text-slate-300 hover:bg-white/10 hover:text-white"}`}
        >
          <span className="grid w-5 place-items-center">
            <span className="rounded-full" style={{ width: SIZE[id], height: SIZE[id], background: `radial-gradient(circle at 32% 30%, ${bodyColor(id)}, color-mix(in srgb, ${bodyColor(id)} 35%, #000))` }} />
          </span>
          {bodyName(id)}
        </button>
      ))}
    </nav>
  );
}
