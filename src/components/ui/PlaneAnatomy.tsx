"use client";
import { AnimatePresence, motion } from "framer-motion";
import { Boxes, Minimize2 } from "lucide-react";
import { useEffect, useState } from "react";
import { PLANE_PARTS } from "@/data/planeParts";
import { sim } from "@/lib/sim";
import { useSimulationStore } from "@/store/useSimulationStore";

/**
 * Při sledování letadla zblízka nabídne rozložený pohled: díly se rozjedou od sebe, každý má štítek
 * a vpravo je jejich seznam. Najetí na řádek zvýrazní díl ve scéně.
 */
export function PlaneAnatomy() {
  const view = useSimulationStore((s) => s.view);
  const explode = useSimulationStore((s) => s.explode);
  const clean = useSimulationStore((s) => s.clean);
  const hovered = useSimulationStore((s) => s.hovered);
  const [near, setNear] = useState(false);

  useEffect(() => {
    if (view !== "plane") { setNear(false); return; }
    const t = window.setInterval(() => setNear(sim.planeDistKm < 1.2), 200);
    return () => window.clearInterval(t);
  }, [view]);

  const set = useSimulationStore.getState().set;
  const showButton = view === "plane" && (near || explode);

  return (
    <>
      <div className={`pointer-events-none absolute inset-x-0 z-20 flex justify-center ${clean ? "bottom-8" : "bottom-[132px] max-md:bottom-[176px]"}`}>
        <AnimatePresence>
          {showButton && (
            <motion.button
              key="btn"
              initial={{ opacity: 0, y: 14, scale: 0.94 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 10 }}
              transition={{ type: "spring", stiffness: 300, damping: 26 }}
              onClick={() => set({ explode: !explode, hovered: null })}
              className={`pointer-events-auto flex h-11 items-center gap-2.5 rounded-full px-5 text-[13px] font-semibold shadow-[0_0_30px_-6px_rgb(125_211_252/0.6)] ${explode ? "glass text-white hover:bg-white/10" : "bg-sky-300 text-slate-950 hover:bg-sky-200"}`}
            >
              {explode ? <Minimize2 size={16} /> : <Boxes size={16} />}
              {explode ? "Složit letadlo" : "Z čeho se letadlo skládá"}
            </motion.button>
          )}
        </AnimatePresence>
      </div>

      <AnimatePresence>
        {explode && view === "plane" && (
          <motion.aside
            key="anatomy"
            initial={{ opacity: 0, x: 50 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 40 }}
            transition={{ type: "spring", stiffness: 220, damping: 28, delay: 0.3 }}
            className="glass scroll-thin pointer-events-auto absolute right-3 top-1/2 z-20 max-h-[calc(100dvh-230px)] w-[290px] -translate-y-1/2 overflow-y-auto rounded-2xl p-4 max-md:hidden"
            aria-label="Díly letadla"
          >
            <div className="text-[10px] font-semibold uppercase tracking-[0.2em] text-sky-300">Anatomie letadla</div>
            <h3 className="display mt-0.5 text-xl text-white">Z čeho se skládá</h3>
            <ol className="mt-3 space-y-0.5">
              {PLANE_PARTS.map((p, i) => {
                const key = `part-${p.id}`;
                const on = hovered === key;
                return (
                  <motion.li
                    key={p.id}
                    initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.45 + i * 0.07 }}
                    onPointerEnter={() => set({ hovered: key })}
                    onPointerLeave={() => set({ hovered: null })}
                    className={`flex cursor-default items-center gap-2.5 rounded-lg px-2 py-1.5 transition-colors ${on ? "bg-white/10" : ""}`}
                  >
                    <span className="nums w-5 text-[11px] text-slate-500">{String(i + 1).padStart(2, "0")}</span>
                    <span className="size-2 rounded-full" style={{ background: p.color, boxShadow: on ? `0 0 10px ${p.color}` : undefined }} />
                    <span className="min-w-0">
                      <span className="block text-[13px] font-medium text-white">{p.name}</span>
                      <span className="block text-[11px] text-slate-400">{p.short}</span>
                    </span>
                  </motion.li>
                );
              })}
            </ol>
            <p className="mt-3 text-[11px] leading-snug text-slate-400">Najeďte na díl v seznamu nebo na jeho štítek a zobrazí se, k čemu slouží.</p>
          </motion.aside>
        )}
      </AnimatePresence>
    </>
  );
}
