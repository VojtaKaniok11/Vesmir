"use client";
import { CalendarClock, Pause, Play } from "lucide-react";
import { useEffect, useRef } from "react";
import { bodyName } from "@/data/bodies";
import { INFO } from "@/data/solarSystemData";
import { DAY, daysSinceJ2000 } from "@/lib/astro";
import { sim } from "@/lib/sim";
import { SPEEDS, useSimulationStore } from "@/store/useSimulationStore";

// Posuvník: 0 = reálný čas, ±1 = ±1 rok/s, mezi tím logaritmicky.
const MAX = Math.log(31_557_600);
const toSlider = (v: number) => (Math.sign(v) * Math.log(Math.max(1, Math.abs(v)))) / MAX;
const fromSlider = (x: number) => {
  const v = Math.exp(Math.abs(x) * MAX);
  return v < 1.4 ? 1 : Math.sign(x) * v;
};

function describe(v: number) {
  const a = Math.abs(v), s = v < 0 ? "−" : "";
  const f = (n: number, u: string) => `${s}${n.toLocaleString("cs", { maximumFractionDigits: n < 10 ? 1 : 0 })} ${u}/s`;
  if (v === 1) return "Reálný čas (1×)";
  if (a < 60) return f(a, "s");
  if (a < 3600) return f(a / 60, "min");
  if (a < 86_400) return f(a / 3600, "h");
  if (a < 2_629_800) { const n = a / 86_400; return f(n, n < 1.05 ? "den" : n % 1 > 0.05 && n < 10 ? "dne" : n < 5 ? "dny" : "dní"); }
  if (a < 31_557_000) return f(a / 2_629_800, "měs.");
  return f(1, "rok");
}

const dateFmt = new Intl.DateTimeFormat("cs", { day: "numeric", month: "long", year: "numeric" });
const timeFmt = new Intl.DateTimeFormat("cs", { hour: "2-digit", minute: "2-digit", second: "2-digit" });

/** Kolik oběhů a otočení těleso vykonalo od chvíle, kdy jsme ho začali sledovat. */
function Counter() {
  const selected = useSimulationStore((s) => s.selected);
  const date = useSimulationStore((s) => s.date);
  const since = useRef({ id: "", t: 0 });
  useEffect(() => { since.current = { id: selected ?? "", t: sim.time }; }, [selected]);
  if (!selected || since.current.id !== selected) return null;
  const i = INFO[selected];
  const d = daysSinceJ2000(date) - daysSinceJ2000(since.current.t);
  const n = (x: number) => Math.abs(x).toLocaleString("cs", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return (
    <div className="nums hidden whitespace-nowrap text-xs text-slate-400 lg:block">
      <span className="text-slate-200">{bodyName(selected)}</span> od začátku sledování:{" "}
      {i.periodDays !== 0 && <><span className="text-slate-100">{n(d / i.periodDays)}</span> oběhu, </>}
      <span className="text-slate-100">{n(d / i.rotationDays)}</span> otočení
    </div>
  );
}

export function TimeControls() {
  const { speed, playing, date, resumeSpeed, setSpeed, togglePlay, set } = useSimulationStore();
  const today = Math.abs(date - Date.now()) < DAY;
  return (
    <section className="pointer-events-none absolute inset-x-0 bottom-0 z-20 flex justify-center p-3" aria-label="Ovládání času">
      <div className="glass pointer-events-auto w-full max-w-4xl rounded-2xl px-3 py-2.5">
        <div className="flex items-center gap-3">
          <button onClick={togglePlay} aria-label={playing ? "Pozastavit" : "Přehrát"} title="Mezerník" className="grid size-11 shrink-0 place-items-center rounded-full bg-sol text-slate-950 hover:brightness-110">
            {playing ? <Pause size={19} fill="currentColor" /> : <Play size={19} fill="currentColor" className="ml-0.5" />}
          </button>
          <div className="nums min-w-[9.5rem] shrink-0">
            <div className="text-sm font-semibold">{date ? dateFmt.format(date) : "–"}</div>
            <div className="text-xs text-slate-400">{date ? timeFmt.format(date) : ""}</div>
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-baseline justify-between gap-2 text-xs">
              <span className="nums text-slate-200">{playing ? describe(speed) : "Pozastaveno"}</span>
              {resumeSpeed !== null && <span className="hidden truncate text-slate-400 sm:inline">U detailu zpomaleno, po návratu se rychlost obnoví</span>}
            </div>
            <input
              type="range" min={-1} max={1} step={0.005} value={toSlider(speed)} aria-label="Rychlost simulace" aria-valuetext={describe(speed)}
              onChange={(e) => setSpeed(fromSlider(Number(e.target.value)))}
            />
          </div>
          <button
            onClick={() => { sim.time = Date.now(); set({ date: sim.time }); }} disabled={today}
            className="hidden h-9 shrink-0 items-center gap-2 rounded-lg px-2.5 text-[13px] text-slate-200 hover:bg-white/10 disabled:opacity-35 sm:flex"
          >
            <CalendarClock size={16} /> Dnes
          </button>
        </div>
        <div className="mt-1.5 flex items-center justify-between gap-4">
          <div className="scroll-thin flex gap-1 overflow-x-auto">
            {SPEEDS.map((p) => (
              <button
                key={p.value} onClick={() => setSpeed(p.value)} aria-pressed={speed === p.value}
                className={`h-8 shrink-0 rounded-lg px-2.5 text-xs transition-colors ${speed === p.value ? "bg-white/20 font-semibold text-white" : "text-slate-300 hover:bg-white/10"}`}
              >
                {p.label}
              </button>
            ))}
          </div>
          <Counter />
        </div>
      </div>
    </section>
  );
}
