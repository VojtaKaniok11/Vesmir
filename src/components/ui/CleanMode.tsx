"use client";
import { AnimatePresence, motion } from "framer-motion";
import { Eye, MousePointerClick } from "lucide-react";
import { useEffect, useState } from "react";
import { useSimulationStore } from "@/store/useSimulationStore";
import { Altimeter } from "./TopNavigation";

/** Přepne čistý pohled (bez ovládacích lišt). Při zapnutí zavře panel encyklopedie, aby nic nezakrývalo scénu. */
export function toggleClean() {
  const s = useSimulationStore.getState();
  s.set(s.clean ? { clean: false } : { clean: true, drawer: "closed", hovered: null });
}

/**
 * Ovládání čistého pohledu: klávesa H, malé tlačítko pro návrat (po chvíli bez pohybu myši se ztlumí)
 * a krátká nápověda při zapnutí.
 */
export function CleanMode() {
  const clean = useSimulationStore((s) => s.clean);
  const [idle, setIdle] = useState(false);
  const [hint, setHint] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || /INPUT|TEXTAREA|SELECT/.test((e.target as HTMLElement).tagName)) return;
      if (e.key === "h" || e.key === "H") toggleClean();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    if (!clean) return;
    setHint(true);
    const h = window.setTimeout(() => setHint(false), 4200);
    let t = window.setTimeout(() => setIdle(true), 2500);
    const wake = () => {
      setIdle(false);
      window.clearTimeout(t);
      t = window.setTimeout(() => setIdle(true), 2500);
    };
    window.addEventListener("pointermove", wake);
    return () => { window.clearTimeout(h); window.clearTimeout(t); window.removeEventListener("pointermove", wake); setIdle(false); };
  }, [clean]);

  return (
    <AnimatePresence>
      {clean && (
        <motion.div key="clean" className="pointer-events-none absolute inset-0 z-30" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <motion.button
            onClick={toggleClean}
            title="Zobrazit ovládání (H)"
            aria-label="Zobrazit ovládání"
            animate={{ opacity: idle ? 0.35 : 1 }}
            whileHover={{ opacity: 1, scale: 1.05 }}
            className="glass pointer-events-auto absolute left-3 top-3 flex h-10 items-center gap-2 rounded-full px-4 text-[13px] font-medium text-white"
          >
            <Eye size={16} /> Zobrazit ovládání
          </motion.button>
          <div className="absolute right-3 top-3"><Altimeter /></div>
          <AnimatePresence>
            {hint && (
              <motion.div
                initial={{ opacity: 0, y: 16, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 10 }}
                transition={{ type: "spring", stiffness: 260, damping: 26 }}
                className="absolute inset-x-0 bottom-10 flex justify-center px-4"
              >
                <div className="glass flex items-center gap-3 rounded-full px-5 py-2.5 text-[13px] text-slate-200">
                  <MousePointerClick size={16} className="text-sol" />
                  Čistý pohled bez ovládání. Popisky a vysvětlivky zůstávají, ovládání vrátíte klávesou H.
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
