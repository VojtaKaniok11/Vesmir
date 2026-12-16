"use client";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowDown, ArrowUp } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { bodyName, bodyRadiusKm } from "@/data/bodies";
import { useSimulationStore } from "@/store/useSimulationStore";

/** Zajímavé výšky nad Zemí: při jejich překročení vyskočí krátké vysvětlení. */
const EARTH_MARKS = [
  { km: 10.5, short: "Letadla", title: "Letová hladina dopravních letadel", text: "Kolem 10 km je vzduch řidší, takže letadla spotřebují méně paliva. Venku bývá −50 °C." },
  { km: 12, short: "Konec počasí", title: "Konec troposféry", text: "Nad touto hranicí už nevznikají běžné mraky, déšť ani bouřky. Obsahuje tři čtvrtiny vzduchu celé atmosféry." },
  { km: 25, short: "Ozon", title: "Ozonová vrstva", text: "Nejvíc ozonu je ve výšce 20–30 km. Pohlcuje většinu ultrafialového záření, které by jinak spálilo život na povrchu." },
  { km: 41.4, short: "Rekordní seskok", title: "Nejvyšší seskok padákem", text: "Z 41,4 km seskočil v roce 2014 Alan Eustace. Při volném pádu překonal rychlost zvuku." },
  { km: 85, short: "Meteory", title: "Tady shoří meteory", text: "Většina meteorů se rozžhaví a shoří ve výšce 80–100 km. Vidíme je jako padající hvězdy." },
  { km: 100, short: "Hranice vesmíru", title: "Kármánova hranice", text: "Ve 100 km výšky podle mezinárodní dohody začíná vesmír. Kdo ji překročí, je astronaut." },
  { km: 408, short: "ISS", title: "Dráha stanice ISS", text: "Stanice obletí Zemi za 92 minut, posádka tak vidí 16 východů Slunce denně." },
  { km: 20_200, short: "GPS", title: "Družice GPS", text: "Ve výšce kolem 20 200 km krouží přes 30 navigačních družic. Telefon určuje polohu podle zpoždění jejich signálu." },
  { km: 35_786, short: "Geostacionární", title: "Geostacionární dráha", text: "Družice tu obíhá stejně rychle, jako se Země otáčí, takže visí pořád nad jedním místem. Proto míří satelitní antény stále stejně." },
];

const MIN = -2, MAX = 10; // 10 m až 10 mld. km
const DECADES = [
  { e: -2, label: "10 m" }, { e: 0, label: "1 km" }, { e: 2, label: "100 km" }, { e: 4, label: "10 tis. km" },
  { e: 6, label: "1 mil. km" }, { e: 8, label: "100 mil. km" }, { e: 10, label: "10 mld. km" },
];
const pos = (km: number) => 1 - (Math.min(MAX, Math.max(MIN, Math.log10(Math.max(km, 1e-6)))) - MIN) / (MAX - MIN);

type Toast = { key: number; up: boolean; title: string; km: number };

/**
 * Logaritmické pravítko vzdálenosti vpravo a upozornění na hranice, které kamera právě překročila.
 * Na pravítku se dá vyčíst, o kolik řádů se při přiblížení měníme.
 */
export function ZoomScale() {
  const km = useSimulationStore((s) => s.altitudeKm);
  const body = useSimulationStore((s) => s.altitudeBody);
  const drawer = useSimulationStore((s) => s.drawer);
  const ready = useSimulationStore((s) => s.ready);
  const caption = useSimulationStore((s) => s.caption);
  const explode = useSimulationStore((s) => s.explode);
  const prev = useRef<{ km: number; body: string } | null>(null);
  const [toast, setToast] = useState<Toast | null>(null);

  useEffect(() => {
    const p = prev.current;
    prev.current = { km, body };
    if (!p || p.body !== body || body !== "earth" || !ready) return;
    const lo = Math.min(p.km, km), hi = Math.max(p.km, km);
    // skok o mnoho řádů (teleport kamery) neohlašujeme
    if (hi / Math.max(lo, 1e-3) > 50) return;
    const crossed = EARTH_MARKS.filter((m) => m.km > lo && m.km <= hi);
    if (!crossed.length) return;
    const up = km > p.km;
    const m = up ? crossed[crossed.length - 1] : crossed[0];
    setToast({ key: Date.now(), up, title: m.title, km: m.km });
  }, [km, body, ready]);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 3500);
    return () => window.clearTimeout(t);
  }, [toast]);

  const y = pos(km);
  const marks = body === "earth" ? EARTH_MARKS.filter((m) => ["Letadla", "Hranice vesmíru", "ISS", "Geostacionární"].includes(m.short)) : [];
  const diameter = bodyRadiusKm(body) * 2;

  return (
    <>
      <div
        aria-hidden
        className={`pointer-events-none absolute right-3 top-1/2 z-10 h-[min(46vh,360px)] w-44 -translate-y-1/2 transition-opacity duration-500 max-md:hidden ${drawer === "open" || drawer === "full" || caption || explode ? "opacity-0" : "opacity-100"}`}
      >
        <div className="absolute inset-y-0 right-[84px] w-px bg-gradient-to-b from-white/5 via-white/25 to-white/5" />
        {DECADES.map((d) => (
          <div key={d.e} className="absolute right-[84px] flex items-center gap-1.5" style={{ top: `${pos(10 ** d.e) * 100}%`, transform: "translateY(-50%)" }}>
            <span className="nums text-[9.5px] text-slate-500">{d.label}</span>
            <span className="h-px w-2 bg-white/30" />
          </div>
        ))}
        {marks.map((m) => (
          <div key={m.short} className="absolute left-[calc(100%-86px)] flex items-center gap-1.5" style={{ top: `${pos(m.km) * 100}%`, transform: "translateY(-50%)" }}>
            <span className="size-1 rounded-full bg-sky-300/80" />
            <span className="whitespace-nowrap text-[9.5px] text-sky-300/80">{m.short}</span>
          </div>
        ))}
        <div className="absolute left-[calc(100%-84px)] flex items-center gap-1" style={{ top: `${pos(diameter) * 100}%`, transform: "translateY(-50%)" }}>
          <span className="h-px w-3 bg-amber-200/70" />
          <span className="whitespace-nowrap text-[9.5px] text-amber-200/80">⌀ {bodyName(body)}</span>
        </div>
        {/* právě překročená hranice: jen jeden řádek u pravítka, sám zmizí */}
        <AnimatePresence>
          {toast && (
            <motion.div
              key={toast.key}
              initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, transition: { duration: 0.6 } }}
              className="absolute right-[150px] flex items-center gap-1 whitespace-nowrap text-[11px] text-sky-200/90 [text-shadow:0_1px_6px_#000]"
              style={{ top: `${pos(toast.km) * 100}%`, transform: "translateY(-50%)" }}
              role="status"
            >
              {toast.up ? <ArrowUp size={11} /> : <ArrowDown size={11} />}
              {toast.title}
            </motion.div>
          )}
        </AnimatePresence>
        {/* ukazatel aktuální vzdálenosti */}
        <div className="absolute right-[80px] flex items-center" style={{ top: `${y * 100}%`, transform: "translateY(-50%)", transition: "top 0.25s linear" }}>
          <span className="mr-1.5 rounded bg-sol px-1.5 py-px text-[10px] font-semibold text-slate-950 shadow-[0_0_14px_rgb(255_196_92/0.6)]">KAMERA</span>
          <span className="size-0 border-y-[5px] border-l-[7px] border-y-transparent border-l-sol" />
        </div>
      </div>

    </>
  );
}
