"use client";
import { AnimatePresence, animate, motion } from "framer-motion";
import { BookOpen } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { bodyColor, bodyName, type BodyId } from "@/data/bodies";
import { INFO } from "@/data/solarSystemData";
import { sim } from "@/lib/sim";
import { useSimulationStore } from "@/store/useSimulationStore";

/** Číslo, které při objevení naběhne od nuly. */
function CountUp({ value, suffix }: { value: number; suffix: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const c = animate(0, value, {
      duration: 1.4, ease: [0.16, 0.9, 0.24, 1], delay: 0.5,
      onUpdate: (v) => { if (ref.current) ref.current.textContent = Math.round(v).toLocaleString("cs"); },
    });
    return () => c.stop();
  }, [value]);
  return <span><span ref={ref}>0</span> {suffix}</span>;
}

const letters = {
  hidden: { opacity: 0, y: "0.5em", filter: "blur(8px)" },
  show: { opacity: 1, y: 0, filter: "blur(0px)" },
};

/**
 * Titulek po doletu k tělesu, jako v dokumentu: kategorie, jméno, jedna věta a tři čísla.
 * Po chvíli sám zmizí, podrobnosti zůstávají v encyklopedii.
 */
export function ArrivalCard() {
  const view = useSimulationStore((s) => s.view);
  const selected = useSimulationStore((s) => s.selected);
  const flight = useSimulationStore((s) => s.flight);
  const clean = useSimulationStore((s) => s.clean);
  const [shown, setShown] = useState<{ id: BodyId; key: number } | null>(null);
  const [side, setSide] = useState<"right" | "left">("right");
  const box = useRef<HTMLDivElement>(null);

  // titulek stojí vedle planety v prázdném prostoru, ne přes ni; sleduje ji, když se pohne
  useEffect(() => {
    let raf = 0, x = NaN, y = NaN, cur: "right" | "left" = "right";
    const tick = () => {
      raf = requestAnimationFrame(tick);
      const el = box.current, fx = sim.camFx;
      if (!el || window.innerWidth < 768 || !fx.sOn) return;
      const W = window.innerWidth, H = window.innerHeight;
      const open = useSimulationStore.getState().drawer === "open";
      const rightLimit = W - (open && W >= 900 ? 448 : 28); // vpravo případně panel encyklopedie
      const leftLimit = 130; // lišta planet
      const cw = 340, ch = el.offsetHeight || 220, gap = 40;
      const spaceR = rightLimit - (fx.sx + fx.sr + gap), spaceL = fx.sx - fx.sr - gap - leftLimit;
      // uživatel chce titulek vpravo, doleva jen když tam vpravo opravdu není místo
      const want = spaceR >= cw * 0.8 || spaceR + 140 >= spaceL ? "right" : "left";
      if (want !== cur) { cur = want; setSide(want); }
      // vedle otevřeného panelu se titulek nemusí vejít; tytéž údaje pak ukazuje panel, titulek nepřekrývá planetu
      const fits = !(open && W >= 900) || Math.max(spaceR, spaceL) >= cw * 0.85;
      const o = fits ? "1" : "0";
      if (el.style.opacity !== o) { el.style.opacity = o; el.style.transition = "opacity 0.4s"; }
      const tx = want === "right"
        ? Math.min(fx.sx + fx.sr + gap, rightLimit - cw)
        : Math.max(fx.sx - fx.sr - gap - cw, leftLimit);
      const ty = Math.min(Math.max(fx.sy - ch / 2, 132), H - 150 - ch);
      if (Number.isNaN(x)) { x = tx; y = ty; }
      x += (tx - x) * 0.12; y += (ty - y) * 0.12;
      el.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0)`;
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  useEffect(() => {
    setShown(null);
    if (view !== "body" || !selected) return;
    let hide = 0, stop = () => {};
    // čekáme, až kamera doletí (stav přeletu žije mimo React)
    const poll = window.setInterval(() => {
      if (sim.camFx.flight === flight && sim.camFx.t > 0.82) {
        window.clearInterval(poll);
        setShown({ id: selected, key: flight });
        hide = window.setTimeout(() => setShown(null), 9000);
        const since = performance.now();
        const watch = window.setInterval(() => {
          if (performance.now() - since > 1500 && sim.camFx.t >= 1 && (Math.abs(sim.camFx.zoom) > 1.2 || sim.camFx.turn > 1.5)) setShown(null);
        }, 150);
        stop = () => window.clearInterval(watch);
      }
    }, 100);
    return () => { window.clearInterval(poll); window.clearTimeout(hide); stop(); };
  }, [view, selected, flight]);

  useEffect(() => {
    useSimulationStore.getState().set({ caption: !!shown });
  }, [shown]);

  const info = shown && INFO[shown.id];
  const name = shown ? bodyName(shown.id) : "";
  const color = shown ? bodyColor(shown.id) : "#fff";
  const right = side === "right";

  return (
    <div
      ref={box}
      className="pointer-events-none absolute z-10 max-md:inset-x-0 max-md:bottom-[172px] max-md:flex max-md:justify-center max-md:px-4 md:left-0 md:top-0 md:w-[340px]"
    >
      <AnimatePresence mode="wait">
        {shown && info && (
          <motion.div
            key={shown.key}
            initial="hidden" animate="show" exit={{ opacity: 0, y: 12, filter: "blur(6px)", transition: { duration: 0.5 } }}
            className={`max-w-[560px] max-md:text-center ${right ? "md:text-left" : "md:text-right"}`}
            aria-live="polite"
          >
            <motion.div
              variants={{ hidden: { opacity: 0, letterSpacing: "0.6em" }, show: { opacity: 1, letterSpacing: "0.28em", transition: { duration: 1.1, ease: [0.16, 0.9, 0.24, 1] } } }}
              className={`flex items-center gap-2 text-[11px] max-md:justify-center ${right ? "md:justify-start" : "md:justify-end"} font-semibold uppercase text-slate-300`}
            >
              <span className="h-px w-8" style={{ background: `linear-gradient(90deg, transparent, ${color})` }} />
              {info.category}
              <span className="h-px w-8" style={{ background: `linear-gradient(90deg, ${color}, transparent)` }} />
            </motion.div>
            <motion.h2
              aria-label={name}
              variants={{ show: { transition: { staggerChildren: 0.045, delayChildren: 0.1 } } }}
              className="display mt-1 text-4xl leading-none text-white md:text-6xl"
              style={{ textShadow: `0 0 40px color-mix(in srgb, ${color} 45%, transparent), 0 2px 20px rgb(0 0 0 / 0.8)` }}
            >
              {[...name].map((ch, i) => (
                <motion.span key={i} variants={letters} transition={{ duration: 0.6, ease: [0.16, 0.9, 0.24, 1] }} className="inline-block whitespace-pre">
                  {ch}
                </motion.span>
              ))}
            </motion.h2>
            <motion.p
              variants={{ hidden: { opacity: 0, y: 8 }, show: { opacity: 1, y: 0, transition: { delay: 0.55, duration: 0.6 } } }}
              className="mt-3 max-w-md text-[15px] max-md:mx-auto leading-snug text-slate-200 [text-shadow:0_1px_10px_#000]"
            >
              {info.tagline}
            </motion.p>
            <motion.dl
              variants={{ hidden: {}, show: { transition: { staggerChildren: 0.12, delayChildren: 0.75 } } }}
              className={`mt-4 flex gap-5 max-md:hidden ${right ? "justify-start" : "justify-end"}`}
            >
              {[
                ["Průměr", <CountUp key="d" value={info.physical.diameterKm} suffix="km" />],
                [shown.id === "sun" ? "Otočka" : "Délka dne", info.physical.day],
                [info.orbitLabel ?? "Délka roku", info.physical.orbit],
              ].map(([k, v]) => (
                <motion.div
                  key={String(k)}
                  variants={{ hidden: { opacity: 0, y: 10 }, show: { opacity: 1, y: 0 } }}
                  className="max-w-[11rem] border-t pt-1.5 text-left" style={{ borderColor: color }}
                >
                  <dt className="text-[10px] uppercase tracking-[0.16em] text-slate-400">{k}</dt>
                  <dd className="nums text-sm font-medium text-white [text-shadow:0_1px_8px_#000]">{v}</dd>
                </motion.div>
              ))}
            </motion.dl>
            {clean && (
              <motion.button
                variants={{ hidden: { opacity: 0, y: 8 }, show: { opacity: 1, y: 0, transition: { delay: 1.2 } } }}
                onClick={() => useSimulationStore.getState().set({ drawer: "open" })}
                className="glass pointer-events-auto mt-4 inline-flex items-center gap-2 rounded-full px-4 py-2 text-[13px] font-medium text-white hover:bg-white/10"
                style={{ borderColor: `color-mix(in srgb, ${color} 50%, transparent)` }}
              >
                <BookOpen size={14} /> Všechny vysvětlivky
              </motion.button>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
