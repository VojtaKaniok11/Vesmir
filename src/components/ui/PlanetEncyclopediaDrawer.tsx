"use client";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronLeft, ChevronRight, Maximize2, Minimize2, PanelRightClose, PanelRightOpen, X } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { MOON_CFG, bodyColor, bodyName, isMoon, type BodyId } from "@/data/bodies";
import { DEMOS, INFO, TEXTURE_CREDIT, type BodyInfo, type DemoId, type Photo } from "@/data/solarSystemData";
import { useSimulationStore, type Tab } from "@/store/useSimulationStore";
import { PhenomenaVisualizer } from "./PhenomenaVisualizer";

const num = (n: number, d = 0) => n.toLocaleString("cs", { maximumFractionDigits: d });

function Section({ title, children }: { title: string; children: ReactNode }) {
  return <section className="break-inside-avoid pt-6"><h3 className="mb-2.5 text-[15px] font-semibold text-white">{title}</h3>{children}</section>;
}

/** Piktogram sklonu osy vůči dráze. */
function TiltIcon({ tilt, color }: { tilt: number; color: string }) {
  return (
    <svg viewBox="0 0 64 64" className="size-14 shrink-0" role="img" aria-label={`Sklon osy ${num(tilt, 2)} stupně`}>
      <line x1="4" y1="32" x2="60" y2="32" stroke="#64748b" strokeWidth="1" strokeDasharray="3 3" />
      <line x1="32" y1="4" x2="32" y2="60" stroke="#64748b" strokeWidth="1" strokeDasharray="2 4" />
      <g transform={`rotate(${tilt} 32 32)`}>
        <line x1="32" y1="5" x2="32" y2="59" stroke="#fff" strokeWidth="1.6" />
        <circle cx="32" cy="32" r="14" fill={color} />
        <ellipse cx="32" cy="32" rx="14" ry="4" fill="none" stroke="#020617" strokeOpacity=".55" />
        <path d="M29 9 32 3.5 35 9z" fill="#fff" />
      </g>
    </svg>
  );
}

function compareToEarth(d: number) {
  const r = d / 12742;
  if (Math.abs(r - 1) < 0.005) return "";
  return r >= 1 ? `${num(r, 1)}× průměr Země` : `${num(r * 100, r < 0.01 ? 1 : 0)} % průměru Země`;
}

function Overview({ id, info }: { id: BodyId; info: BodyInfo }) {
  const p = info.physical, color = bodyColor(id);
  const select = useSimulationStore((s) => s.select);
  const rows: [string, string, string?][] = [
    [info.orbitLabel ?? "Oběh kolem Slunce", p.orbit],
    ["Oběžná rychlost", p.orbitSpeed],
    [info.distanceLabel ?? "Vzdálenost od Slunce", p.distance, p.distanceAu],
    ["Otočení kolem osy", p.day],
    ["Průměr", `${num(p.diameterKm, 1)} km`, compareToEarth(p.diameterKm)],
    ["Gravitace", p.gravity],
    ["Teplota", p.temperature],
  ];
  return (
    <>
      {info.intro.map((t) => <p key={t} className="mt-3 text-[15px] leading-relaxed text-slate-200">{t}</p>)}

      <Section title="Základní údaje">
        <dl className="divide-y divide-white/8">
          {rows.map(([k, v, sub]) => (
            <div key={k} className="grid grid-cols-[9.5rem_1fr] gap-3 py-2 text-sm">
              <dt className="text-slate-400">{k}</dt>
              <dd className="nums text-slate-100">{v}{sub && <span className="block text-xs text-slate-400">{sub}</span>}</dd>
            </div>
          ))}
          <div className="grid grid-cols-[9.5rem_1fr] items-center gap-3 py-2 text-sm">
            <dt className="text-slate-400">Sklon osy</dt>
            <dd className="nums flex items-center gap-3 text-slate-100"><TiltIcon tilt={p.tilt} color={color} /> {num(p.tilt, 2)}°</dd>
          </div>
        </dl>
      </Section>

      <Section title="Co tu najdete">
        <ul className="space-y-3">
          {info.features.map((f) => (
            <li key={f.name} className="text-sm leading-relaxed text-slate-300"><strong className="block font-semibold text-slate-100">{f.name}</strong>{f.text}</li>
          ))}
        </ul>
      </Section>

      {info.atmosphere && (
        <Section title="Atmosféra">
          <p className="mb-4 text-sm leading-relaxed text-slate-300">{info.atmosphere.summary}</p>
          <ul className="space-y-2.5">
            {info.atmosphere.gases.map((g) => (
              <li key={g.name} className="text-sm">
                <div className="flex justify-between"><span>{g.name}</span><span className="nums text-slate-300">{num(g.pct, 3)} %</span></div>
                <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-white/10">
                  <motion.div initial={{ width: 0 }} animate={{ width: `${Math.max(0.6, g.pct)}%` }} transition={{ duration: 0.7, ease: "easeOut" }} className="h-full rounded-full" style={{ background: g.color }} />
                </div>
              </li>
            ))}
          </ul>
          <ol className="mt-5 overflow-hidden rounded-xl">
            {info.atmosphere.layers.map((l, i, a) => (
              <li key={l.name} className="px-3.5 py-2.5 text-sm" style={{ background: `color-mix(in srgb, ${color} ${8 + (i / a.length) * 24}%, #070c1a)` }}>
                <div className="flex justify-between gap-3"><strong className="font-semibold">{l.name}</strong><span className="nums text-right text-xs leading-5 text-slate-300">{l.range}</span></div>
                <p className="mt-0.5 text-[13px] leading-snug text-slate-300">{l.note}</p>
              </li>
            ))}
          </ol>
        </Section>
      )}

      {info.moons && (
        <Section title={info.moons.total ? `Měsíce (${info.moons.total} známých)` : "Měsíce"}>
          <p className="text-sm leading-relaxed text-slate-300">{info.moons.note}</p>
          <div className="mt-3 grid grid-cols-2 gap-2">
            {info.moons.ids.map((m) => isMoon(m) && (
              <button key={m} onClick={() => select(m)} className="rounded-xl bg-white/5 p-3 text-left transition-colors hover:bg-white/12">
                <span className="block size-10 rounded-full bg-cover" style={{ backgroundImage: `radial-gradient(circle at 32% 30%, transparent 30%, rgb(0 0 0 / .75)), url(/textures/${MOON_CFG[m].texture === "moon" ? "moon_2k" : MOON_CFG[m].texture}.webp)`, backgroundSize: "auto, 200% 100%" }} />
                <span className="mt-2 block text-sm font-semibold">{bodyName(m)}</span>
                <span className="nums block text-xs text-slate-400">{num(INFO[m].physical.diameterKm)} km</span>
                <span className="mt-1 block text-xs leading-snug text-slate-300">{INFO[m].tagline}</span>
              </button>
            ))}
          </div>
        </Section>
      )}
      {isMoon(id) && (
        <button onClick={() => select(MOON_CFG[id].parent)} className="mt-6 rounded-lg bg-white/10 px-3.5 py-2 text-sm hover:bg-white/15">
          Přeletět zpět k tělesu {bodyName(MOON_CFG[id].parent)}
        </button>
      )}
      <p className="mt-8 text-xs leading-relaxed text-slate-500">{TEXTURE_CREDIT}</p>
    </>
  );
}

/** Když se snímek nenačte, karta ukáže barevný náhled tělesa místo prázdna. */
function SafeImage({ photo, color, className }: { photo: Photo; color: string; className: string }) {
  const [failed, setFailed] = useState(false);
  if (failed) return <div className={`${className} grid place-items-center bg-black`}><span className="size-1/3 min-h-20 rounded-full" style={{ aspectRatio: 1, background: `radial-gradient(circle at 30% 30%, ${color}, #000)` }} /></div>;
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={photo.src} alt={`${photo.title}. ${photo.text}`} loading="lazy" onError={() => setFailed(true)} className={className} />;
}

function Gallery({ id, photos }: { id: BodyId; photos: Photo[] }) {
  const [open, setOpen] = useState<number | null>(null);
  const color = bodyColor(id);
  const close = useRef<HTMLButtonElement>(null);
  const isOpen = open !== null;
  useEffect(() => {
    if (!isOpen) return;
    close.current?.focus();
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(null);
      if (e.key === "ArrowRight") setOpen((i) => ((i ?? 0) + 1) % photos.length);
      if (e.key === "ArrowLeft") setOpen((i) => ((i ?? 0) - 1 + photos.length) % photos.length);
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [isOpen, photos.length]);
  const p = open !== null ? photos[open] : null;
  const step = (d: number) => setOpen((i) => ((i ?? 0) + d + photos.length) % photos.length);
  return (
    <div className="mt-4 space-y-5 @3xl:grid @3xl:grid-cols-2 @3xl:gap-6 @3xl:space-y-0">
      {photos.map((ph, i) => (
        <figure key={ph.src}>
          <button onClick={() => setOpen(i)} className="block w-full overflow-hidden rounded-xl bg-black" aria-label={`Zvětšit: ${ph.title}`}>
            <SafeImage photo={ph} color={color} className="h-56 w-full object-cover transition-transform duration-500 hover:scale-105" />
          </button>
          <figcaption className="mt-2 text-sm leading-relaxed text-slate-300"><strong className="block font-semibold text-slate-100">{ph.title}</strong>{ph.text}<span className="mt-0.5 block text-xs text-slate-400">{ph.credit}</span></figcaption>
        </figure>
      ))}
      {p && (
        <div data-lightbox role="dialog" aria-modal="true" aria-label={p.title} className="fixed inset-0 z-50 flex flex-col bg-black/95 p-4" onClick={(e) => { if (e.target === e.currentTarget) setOpen(null); }}>
          <button ref={close} onClick={() => setOpen(null)} aria-label="Zavřít" className="absolute right-4 top-4 z-10 grid size-11 place-items-center rounded-full bg-white/10 hover:bg-white/20"><X size={20} /></button>
          <SafeImage key={p.src} photo={p} color={color} className="m-auto min-h-0 max-w-full flex-1 object-contain" />
          <div className="mx-auto flex w-full max-w-3xl items-center gap-4 pt-4">
            {photos.length > 1 && <button onClick={() => step(-1)} aria-label="Předchozí" className="grid size-11 shrink-0 place-items-center rounded-full bg-white/10 hover:bg-white/20"><ChevronLeft size={20} /></button>}
            <p className="flex-1 text-sm leading-relaxed text-slate-300"><strong className="block text-base text-white">{p.title}</strong>{p.text} <span className="text-slate-400">{p.credit}</span></p>
            {photos.length > 1 && <button onClick={() => step(1)} aria-label="Další" className="grid size-11 shrink-0 place-items-center rounded-full bg-white/10 hover:bg-white/20"><ChevronRight size={20} /></button>}
          </div>
        </div>
      )}
    </div>
  );
}

function Demos({ id, info }: { id: BodyId; info: BodyInfo }) {
  const rest = (Object.keys(DEMOS) as DemoId[]).filter((d) => !info.demos.includes(d));
  const [demo, setDemo] = useState<DemoId>(info.demos[0]);
  return (
    <div className="mt-4">
      <div className="flex flex-wrap gap-1.5">
        {[...info.demos, ...rest].map((d) => (
          <button key={d} onClick={() => setDemo(d)} aria-pressed={demo === d} className={`rounded-lg px-2.5 py-1.5 text-[13px] transition-colors ${demo === d ? "bg-white/20 font-semibold text-white" : "bg-white/5 text-slate-300 hover:bg-white/10"}`}>{DEMOS[d].title}</button>
        ))}
      </div>
      <h3 className="mt-5 text-lg font-semibold">{DEMOS[demo].title}</h3>
      <p className="mb-4 mt-1 text-sm leading-relaxed text-slate-300">{DEMOS[demo].lead}</p>
      <PhenomenaVisualizer key={demo + id} demo={demo} body={id} />
    </div>
  );
}

const TABS: { id: Tab; label: string }[] = [{ id: "overview", label: "Přehled" }, { id: "gallery", label: "Fotografie" }, { id: "demos", label: "Jak to funguje" }];

export function PlanetEncyclopediaDrawer() {
  const { selected, view, drawer, tab, set, clean } = useSimulationStore();
  const scroll = useRef<HTMLDivElement>(null);
  useEffect(() => { scroll.current?.scrollTo(0, 0); }, [selected, tab]);
  const show = selected && view === "body";
  const info = selected ? INFO[selected] : null;
  const full = drawer === "full";
  return (
    <>
      <AnimatePresence>
        {show && info && (drawer === "open" || full) && (
          <motion.aside
            key="drawer" aria-label={`Encyklopedie: ${bodyName(selected)}`}
            initial={{ opacity: 0, x: 60 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 60 }} transition={{ type: "spring", stiffness: 260, damping: 32 }}
            className={`glass @container absolute flex flex-col overflow-hidden select-text ${full ? "inset-0 z-40 !bg-slate-950/92" : "z-30 rounded-2xl max-md:inset-x-2 max-md:bottom-2 max-md:h-[56dvh] md:bottom-[124px] md:right-3 md:top-[76px] md:w-[420px]"}`}
          >
            <header className="shrink-0 px-5 pt-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs" style={{ color: bodyColor(selected) }}>{info.category}</p>
                  <h2 className="display text-3xl leading-tight">{bodyName(selected)}</h2>
                </div>
                <div className="-mr-2 flex text-slate-300">
                  <button className="grid size-9 place-items-center rounded-lg hover:bg-white/10" onClick={() => set({ drawer: full ? "open" : "full" })} aria-label={full ? "Zmenšit panel" : "Na celou obrazovku"}>{full ? <Minimize2 size={16} /> : <Maximize2 size={16} />}</button>
                  {!full && <button className="grid size-9 place-items-center rounded-lg hover:bg-white/10" onClick={() => set({ drawer: "collapsed" })} aria-label="Sbalit panel"><PanelRightClose size={17} /></button>}
                  <button className="grid size-9 place-items-center rounded-lg hover:bg-white/10" onClick={() => set({ drawer: "closed" })} aria-label="Zavřít panel"><X size={18} /></button>
                </div>
              </div>
              <p className="mt-1 text-sm text-slate-300">{info.tagline}</p>
              <div role="tablist" className="mt-3 flex gap-5 border-b border-white/10">
                {TABS.map((t) => (
                  <button key={t.id} role="tab" aria-selected={tab === t.id} onClick={() => set({ tab: t.id })} className={`-mb-px border-b-2 pb-2.5 text-sm transition-colors ${tab === t.id ? "font-semibold text-white" : "border-transparent text-slate-400 hover:text-slate-200"}`} style={tab === t.id ? { borderColor: bodyColor(selected) } : undefined}>{t.label}</button>
                ))}
              </div>
            </header>
            <div ref={scroll} className="scroll-thin min-h-0 flex-1 overflow-y-auto px-5 pb-6">
              <div className={full ? "mx-auto max-w-4xl" : ""}>
                {tab === "overview" && <div className={full ? "columns-1 gap-12 lg:columns-2" : ""}><Overview id={selected} info={info} /></div>}
                {tab === "gallery" && <Gallery key={selected} id={selected} photos={info.photos} />}
                {tab === "demos" && <Demos key={selected} id={selected} info={info} />}
              </div>
            </div>
          </motion.aside>
        )}
      </AnimatePresence>
      {show && info && !clean && (drawer === "collapsed" || drawer === "closed") && (
        <button onClick={() => set({ drawer: "open" })} className="glass absolute right-3 top-[76px] z-20 flex items-center gap-2 rounded-xl px-3.5 py-2.5 text-sm font-medium hover:bg-white/10">
          <PanelRightOpen size={16} /> {bodyName(selected)}: vysvětlivky
        </button>
      )}
    </>
  );
}
