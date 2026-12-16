"use client";
import { AnimatePresence, motion } from "framer-motion";
import { Thermometer, Weight, X } from "lucide-react";
import { useEffect, useState } from "react";
import { EARTH_LAYERS } from "@/data/atmosphereLayers";
import { sim } from "@/lib/sim";
import { useSimulationStore } from "@/store/useSimulationStore";

const nf = (n: number) => Math.round(n).toLocaleString("cs");
/** barva teploty: modrá mráz, bílá kolem nuly, oranžová a červená horko */
const tempColor = (t: number) => (t < 0 ? `hsl(${210 - Math.max(-90, t) * 0.2} 90% ${75 + t * 0.15}%)` : `hsl(${40 - Math.min(t, 1500) / 50} 95% ${70 - Math.min(t, 1500) / 60}%)`);

/**
 * Když je kamera v atmosféře Země, z boku přijede karta s vysvětlením vrstvy, ve které právě je:
 * schéma vrstev s polohou kamery, teplota v této výšce a tři zajímavosti. Při přechodu do jiné vrstvy
 * se karta vymění.
 */
export function LayerInfoCard() {
  const layersOn = useSimulationStore((s) => s.layers);
  const explode = useSimulationStore((s) => s.explode);
  const [state, setState] = useState<{ idx: number; alt: number } | null>(null);
  const [closed, setClosed] = useState<string | null>(null);

  useEffect(() => {
    const t = window.setInterval(() => {
      const alt = sim.earthAlt;
      const idx = EARTH_LAYERS.findIndex((l) => alt >= l.from && alt < l.to);
      const visible = sim.layersOpacity > 0.5 && idx >= 0;
      setState((s) => (!visible ? null : s && s.idx === idx && Math.abs(s.alt - alt) < Math.max(0.05, alt * 0.004) ? s : { idx, alt }));
    }, 120);
    return () => window.clearInterval(t);
  }, []);

  const layer = state ? EARTH_LAYERS[state.idx] : null;
  const show = layersOn && !explode && layer && closed !== layer.id;
  const frac = layer && state ? Math.min(1, Math.max(0, (state.alt - layer.from) / (layer.to - layer.from))) : 0;
  const tHere = layer ? layer.temp[0] + (layer.temp[1] - layer.temp[0]) * frac : 0;
  const tMin = layer ? Math.min(...layer.temp) : 0, tMax = layer ? Math.max(...layer.temp) : 1;

  return (
    <div className="pointer-events-none absolute z-10 max-md:inset-x-3 max-md:bottom-[180px] md:bottom-[150px] md:right-[200px] md:w-[370px]">
      <AnimatePresence mode="wait">
        {show && layer && (
          <motion.section
            key={layer.id}
            initial={{ opacity: 0, x: 60, filter: "blur(8px)" }}
            animate={{ opacity: 1, x: 0, filter: "blur(0px)" }}
            exit={{ opacity: 0, y: -16, filter: "blur(6px)", transition: { duration: 0.3 } }}
            transition={{ default: { type: "spring", stiffness: 210, damping: 26 }, filter: { type: "tween", duration: 0.4 } }}
            className="glass pointer-events-auto relative flex gap-4 overflow-hidden rounded-2xl p-4"
            style={{ borderColor: `color-mix(in srgb, ${layer.color} 35%, transparent)`, boxShadow: `0 0 40px -12px ${layer.color}` }}
            aria-live="polite"
          >
            {/* světelný přejezd při příjezdu karty */}
            <motion.span
              aria-hidden className="pointer-events-none absolute inset-y-0 w-24 -skew-x-12"
              style={{ background: `linear-gradient(90deg, transparent, color-mix(in srgb, ${layer.color} 30%, transparent), transparent)` }}
              initial={{ left: "-30%" }} animate={{ left: "130%" }} transition={{ duration: 1.1, delay: 0.25, ease: "easeInOut" }}
            />
            <button
              onClick={() => setClosed(layer.id)} aria-label="Skrýt vysvětlení vrstvy"
              className="absolute right-2 top-2 grid size-7 place-items-center rounded-full text-slate-400 hover:bg-white/10 hover:text-white"
            >
              <X size={14} />
            </button>

            {/* schéma: všechny vrstvy nad sebou, svítí ta aktuální, trojúhelník ukazuje výšku kamery */}
            <div className="relative flex w-7 shrink-0 flex-col-reverse gap-0.5 py-1" aria-hidden>
              {EARTH_LAYERS.map((l, i) => (
                <motion.div
                  key={l.id}
                  className="relative flex-1 rounded-[3px]"
                  initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ delay: 0.15 + i * 0.06, duration: 0.4 }}
                  style={{ background: l.id === layer.id ? l.color : `color-mix(in srgb, ${l.color} 22%, transparent)`, boxShadow: l.id === layer.id ? `0 0 12px ${l.color}` : undefined }}
                >
                  {l.id === layer.id && (
                    <motion.span
                      className="absolute -right-2.5 size-0 border-y-[4px] border-r-[6px] border-y-transparent border-r-white"
                      animate={{ bottom: `calc(${(frac * 100).toFixed(1)}% - 4px)` }} transition={{ duration: 0.3 }}
                    />
                  )}
                </motion.div>
              ))}
            </div>

            <motion.div className="min-w-0 flex-1" initial="h" animate="s" variants={{ s: { transition: { staggerChildren: 0.09, delayChildren: 0.2 } } }}>
              <motion.div variants={item} className="text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-400">
                Právě jste v · <span className="nums">{nf(layer.from)}–{nf(layer.to)} km</span>
              </motion.div>
              <motion.h3 variants={item} className="display text-2xl leading-tight" style={{ color: layer.color, textShadow: `0 0 18px color-mix(in srgb, ${layer.color} 50%, transparent)` }}>
                {layer.name}
              </motion.h3>
              <motion.p variants={item} className="mt-0.5 text-[13px] leading-snug text-slate-200">{layer.lead}</motion.p>

              {/* teplota v této výšce na stupnici vrstvy */}
              <motion.div variants={item} className="mt-3">
                <div className="flex items-center justify-between text-[11px] text-slate-400">
                  <span className="flex items-center gap-1"><Thermometer size={12} /> Teplota tady</span>
                  <span className="nums text-[13px] font-semibold" style={{ color: tempColor(tHere) }}>≈ {nf(tHere)} °C</span>
                </div>
                <div className="relative mt-1 h-1.5 rounded-full" style={{ background: `linear-gradient(90deg, ${tempColor(tMin)}, ${tempColor(tMax)})` }}>
                  {tMax > tMin && (
                    <motion.span
                      className="absolute top-1/2 size-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-slate-950 bg-white"
                      animate={{ left: `${(((tHere - tMin) / (tMax - tMin)) * 100).toFixed(1)}%` }} transition={{ duration: 0.3 }}
                    />
                  )}
                </div>
                <div className="nums mt-0.5 flex justify-between text-[10px] text-slate-500">
                  <span>{nf(tMin)} °C</span><span>{nf(tMax)} °C</span>
                </div>
              </motion.div>

              <motion.ul variants={item} className="mt-2 space-y-1.5 max-md:hidden">
                {layer.facts.map((f, i) => (
                  <motion.li
                    key={i} className="flex gap-2 text-[12.5px] leading-snug text-slate-300"
                    initial={{ opacity: 0, x: 14 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.6 + i * 0.14, duration: 0.4 }}
                  >
                    <span className="mt-[7px] size-1 shrink-0 rounded-full" style={{ background: layer.color }} />
                    {f}
                  </motion.li>
                ))}
              </motion.ul>
              <motion.div variants={item} className="mt-2.5 flex items-center gap-1.5 text-[11px] text-slate-400 max-md:hidden">
                <Weight size={12} /> Obsahuje {layer.mass} hmotnosti celé atmosféry
              </motion.div>
            </motion.div>
          </motion.section>
        )}
      </AnimatePresence>
    </div>
  );
}

const item = { h: { opacity: 0, y: 8 }, s: { opacity: 1, y: 0, transition: { duration: 0.4 } } };
