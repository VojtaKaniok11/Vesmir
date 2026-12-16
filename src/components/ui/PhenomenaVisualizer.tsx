"use client";
import { Pause, Play } from "lucide-react";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { MOONS, MOON_CFG, PLANETS, PLANET_CFG, bodyColor, bodyName, bodyRadiusKm, isMoon, type BodyId } from "@/data/bodies";
import type { DemoId } from "@/data/solarSystemData";

const RAD = Math.PI / 180;
const num = (n: number, d = 0) => n.toLocaleString("cs", { maximumFractionDigits: d, minimumFractionDigits: d });

/* ---------- společné prvky ---------- */
function useFrameLoop(fn: (dt: number, t: number) => void, active = true) {
  const ref = useRef(fn);
  useEffect(() => { ref.current = fn; });
  useEffect(() => {
    if (!active) return;
    let id = 0, last = performance.now(), t = 0;
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now; t += dt;
      ref.current(dt, t);
      id = requestAnimationFrame(loop);
    };
    id = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(id);
  }, [active]);
}

const Stage = ({ children }: { children: ReactNode }) => <div className="overflow-hidden rounded-xl bg-[#04081a]">{children}</div>;
const Note = ({ children }: { children: ReactNode }) => <p className="mt-3 text-sm leading-relaxed text-slate-300">{children}</p>;

function Choice<T extends string>({ value, options, onChange, label }: { value: T; options: [T, string][]; onChange: (v: T) => void; label: string }) {
  return (
    <div role="group" aria-label={label} className="mb-3 flex flex-wrap gap-1 rounded-lg bg-white/5 p-1">
      {options.map(([v, l]) => (
        <button key={v} onClick={() => onChange(v)} aria-pressed={value === v} className={`flex-1 whitespace-nowrap rounded-md px-2.5 py-1.5 text-[13px] ${value === v ? "bg-white/20 font-semibold" : "text-slate-300 hover:bg-white/10"}`}>{l}</button>
      ))}
    </div>
  );
}

function Scrub({ label, value, min, max, step = 1, onChange, playing, onPlay, display }: { label: string; value: number; min: number; max: number; step?: number; onChange: (v: number) => void; playing?: boolean; onPlay?: () => void; display?: string }) {
  return (
    <div className="mt-3 flex items-center gap-3">
      {onPlay && <button onClick={onPlay} aria-label={playing ? "Pozastavit ukázku" : "Přehrát ukázku"} className="grid size-9 shrink-0 place-items-center rounded-full bg-white/10 hover:bg-white/20">{playing ? <Pause size={15} /> : <Play size={15} />}</button>}
      <label className="block flex-1 text-xs text-slate-300">
        <span className="flex justify-between"><span>{label}</span><span className="nums text-slate-100">{display}</span></span>
        <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} />
      </label>
    </div>
  );
}

const Stat = ({ label, value, color }: { label: string; value: string; color?: string }) => (
  <div className="rounded-lg bg-white/5 px-3 py-2"><div className="text-xs text-slate-400">{label}</div><div className="nums text-base font-semibold" style={{ color }}>{value}</div></div>
);

/* ---------- 1. Roční období ---------- */
const SEASON_PLANETS = { earth: { tilt: 23.44, days: 365.25 }, mars: { tilt: 25.19, days: 687 }, saturn: { tilt: 26.73, days: 10759 }, uranus: { tilt: 97.77, days: 30688 } } as const;
type SeasonPlanet = keyof typeof SEASON_PLANETS;

function Seasons({ body }: { body: BodyId }) {
  const start = body in SEASON_PLANETS ? (body as SeasonPlanet) : "earth";
  const [pl, setPl] = useState<SeasonPlanet>(start);
  const [a, setA] = useState(0);
  const [play, setPlay] = useState(true);
  useFrameLoop((dt) => setA((x) => (x + dt * 22) % 360), play);
  const { tilt, days } = SEASON_PLANETS[pl];
  // a = 0: letní slunovrat severní polokoule; deklinace Slunce určuje, kam paprsky dopadají kolmo
  const dec = Math.asin(Math.sin(tilt * RAD) * Math.cos(a * RAD)) / RAD;
  const daylight = (lat: number) => {
    const c = -Math.tan(lat * RAD) * Math.tan(dec * RAD);
    return c <= -1 ? 1 : c >= 1 ? 0 : Math.acos(c) / Math.PI;
  };
  const q = Math.floor((a % 360) / 90); // astronomická období začínají slunovratem a rovnodenností
  const north = ["léto", "podzim", "zima", "jaro"][q], south = ["zima", "jaro", "léto", "podzim"][q];
  const dl = (lat: number) => { const d = daylight(lat); return d === 1 ? "trvalý den" : d === 0 ? "trvalá noc" : `${num(d * 100)} % dne světlo`; };
  const col = bodyColor(pl);
  const ox = 88 - Math.cos(a * RAD) * 62, oy = 92 - Math.sin(a * RAD) * 26;
  return (
    <>
      <Choice label="Planeta" value={pl} onChange={setPl} options={[["earth", "Země"], ["mars", "Mars"], ["saturn", "Saturn"], ["uranus", "Uran"]]} />
      <Stage>
        <svg viewBox="0 0 380 190" className="block w-full" role="img" aria-label={`Sklon osy ${tilt} stupně, na severu je ${north}`}>
          <defs><radialGradient id="sun-s"><stop offset="0" stopColor="#fff3c4" /><stop offset=".5" stopColor="#ffc45c" /><stop offset="1" stopColor="#ffc45c" stopOpacity="0" /></radialGradient></defs>
          <ellipse cx="88" cy="92" rx="62" ry="26" fill="none" stroke="#fff" strokeOpacity=".25" />
          <circle cx="88" cy="92" r="20" fill="url(#sun-s)" />
          <g transform={`translate(${ox} ${oy})`}>
            <circle r="8" fill={col} />
            {/* osa míří v prostoru stále stejným směrem */}
            <line x1={-Math.sin(tilt * RAD) * -15} y1={-Math.cos(tilt * RAD) * 15} x2={Math.sin(tilt * RAD) * -15} y2={Math.cos(tilt * RAD) * 15} stroke="#fff" strokeWidth="1.5" />
            <circle cx={Math.sin(tilt * RAD) * 15} cy={-Math.cos(tilt * RAD) * 15} r="2" fill="#fff" />
          </g>
          <text x="88" y="178" textAnchor="middle" fontSize="10.5" fill="#94a3b8">osa míří stále stejným směrem</text>

          <line x1="178" y1="14" x2="178" y2="176" stroke="#fff" strokeOpacity=".12" />
          {Array.from({ length: 7 }, (_, i) => {
            const y = 40 + i * 17, x1 = 282 - Math.sqrt(Math.max(0, 55 ** 2 - (y - 91) ** 2));
            return <g key={i}><line x1="190" y1={y} x2={x1 - 4} y2={y} stroke="#ffd98a" strokeWidth="1.4" /><path d={`M${x1 - 9} ${y - 3} ${x1 - 3} ${y} ${x1 - 9} ${y + 3}`} fill="none" stroke="#ffd98a" /></g>;
          })}
          <g transform="translate(282 91)">
            <circle r="55" fill={col} />
            {/* naklonění osy vůči Slunci v tomto místě dráhy; Slunce je vlevo */}
            <g transform={`rotate(${-dec})`}>
              <line x1="0" y1="-74" x2="0" y2="74" stroke="#fff" strokeWidth="1.6" />
              <ellipse rx="55" ry="9" fill="none" stroke="#fff" strokeOpacity=".8" />
              {[50, -50].map((l) => <line key={l} x1={-55 * Math.cos(l * RAD)} x2={55 * Math.cos(l * RAD)} y1={-55 * Math.sin(l * RAD)} y2={-55 * Math.sin(l * RAD)} stroke="#fff" strokeOpacity=".4" strokeDasharray="3 3" />)}
            </g>
            <path d="M0 -55A55 55 0 0 1 0 55Z" fill="#020617" fillOpacity=".78" />
            <g transform={`rotate(${-dec})`} fontSize="12" fontWeight="600" fill="#fff" textAnchor="middle">
              <text transform={`translate(0 -80) rotate(${dec})`} dominantBaseline="middle">S</text>
              <text transform={`translate(0 82) rotate(${dec})`} dominantBaseline="middle">J</text>
            </g>
          </g>
        </svg>
      </Stage>
      <Scrub label="Místo na dráze" value={a} min={0} max={360} onChange={(v) => { setPlay(false); setA(v); }} playing={play} onPlay={() => setPlay(!play)} display={`${num((a / 360) * days)}. den po letním slunovratu`} />
      <div className="mt-3 grid grid-cols-2 gap-2">
        <Stat label="Severní polokoule (50° s. š.)" value={`${north}, ${dl(50)}`} />
        <Stat label="Jižní polokoule (50° j. š.)" value={`${south}, ${dl(-50)}`} />
      </div>
      <Note>{pl === "uranus" ? "Uran leží na boku, takže k Slunci střídavě natáčí jeden a druhý pól. Na pólu trvá den i noc 42 let." : "Roční období nezpůsobuje vzdálenost od Slunce, ale sklon osy. Nakloněná polokoule dostává paprsky pod strmějším úhlem a den je na ní delší."}</Note>
    </>
  );
}

/* ---------- 2. Zatmění a fáze ---------- */
function moonPhasePath(f: number, r: number) {
  // f = úhel fáze 0–360 (0 nov, 180 úplněk); vrací tvar osvětlené části
  const k = Math.cos(f * RAD) * r;
  const right = f <= 180;
  return `M0 ${-r}A${r} ${r} 0 0 ${right ? 1 : 0} 0 ${r}A${Math.abs(k)} ${r} 0 0 ${right === k > 0 ? 0 : 1} 0 ${-r}Z`;
}
function Eclipses() {
  const [f, setF] = useState(40);
  const [play, setPlay] = useState(true);
  const [node, setNode] = useState<"in" | "out">("in");
  const clip = useId();
  useFrameLoop((dt) => setF((x) => (x + dt * 24) % 360), play);
  const dragging = useRef(false);
  const ex = 225, ey = 90, R = 62;
  // Slunce je vlevo: nov = Měsíc mezi Sluncem a Zemí
  const mx = ex - Math.cos(f * RAD) * R, my = ey + Math.sin(f * RAD) * R * 0.98;
  const near = (a: number, w: number) => Math.abs(((f - a + 540) % 360) - 180) < w;
  const solar = node === "in" && near(0, 7), lunar = node === "in" && near(180, 11);
  const names = ["nov", "dorůstající srpek", "první čtvrť", "dorůstající Měsíc", "úplněk", "couvající Měsíc", "poslední čtvrť", "ubývající srpek"];
  const name = names[Math.round(f / 45) % 8];
  const move = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!dragging.current) return;
    const b = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - b.left) / b.width) * 380 - ex, y = ((e.clientY - b.top) / b.height) * 180 - ey;
    setF(((Math.atan2(y, -x) / RAD) + 360) % 360);
  };
  return (
    <>
      <Choice label="Rovina dráhy" value={node} onChange={setNode} options={[["in", "Měsíc v rovině Země"], ["out", "Měsíc mimo rovinu"]]} />
      <Stage>
        <svg viewBox="0 0 380 180" className="block w-full touch-none" onPointerMove={move} onPointerUp={() => { dragging.current = false; }} onPointerLeave={() => { dragging.current = false; }} role="img" aria-label={`Fáze: ${name}`}>
          <defs>
            <linearGradient id="cone"><stop offset="0" stopColor="#000" stopOpacity=".85" /><stop offset="1" stopColor="#000" stopOpacity="0" /></linearGradient>
            <clipPath id={clip}><circle r="26" /></clipPath>
          </defs>
          <rect width="380" height="180" fill="#0b1433" />
          <circle cx="-38" cy="90" r="66" fill="#ffc45c" />
          {[30, 60, 90, 120, 150].map((y) => <line key={y} x1="40" x2="150" y1={y} y2={y} stroke="#ffd98a" strokeOpacity=".3" strokeDasharray="5 6" />)}
          <circle cx={ex} cy={ey} r={R} fill="none" stroke="#fff" strokeOpacity=".25" />
          <path d={`M${ex} ${ey - 17}L380 ${ey - 8}V${ey + 8}L${ex} ${ey + 17}Z`} fill="url(#cone)" />
          <path d={`M${mx} ${my - 6.5}L${mx + 64} ${my}L${mx} ${my + 6.5}Z`} fill="#000" fillOpacity={node === "in" ? 0.7 : 0.25} />
          <circle cx={ex} cy={ey} r="17" fill="#6ea8ff" /><path d={`M${ex} ${ey - 17}a17 17 0 0 1 0 34Z`} fill="#020617" fillOpacity=".75" />
          {solar && <circle cx={ex - 15} cy={ey + (my - ey) * 0.6} r="3" fill="#000" />}
          <g onPointerDown={() => { dragging.current = true; setPlay(false); }} className="cursor-grab">
            <circle cx={mx} cy={my} r="16" fill="transparent" />
            <circle cx={mx} cy={my} r="6.5" fill={lunar ? "#b5482a" : "#e5e7eb"} />{!lunar && <path d={`M${mx} ${my - 6.5}a6.5 6.5 0 0 1 0 13Z`} fill="#020617" fillOpacity=".8" />}
          </g>
          <g transform="translate(343 38)">
            <circle r="28" fill="#020617" />
            <g clipPath={`url(#${clip})`}><circle r="26" fill="#1b2136" /><path d={moonPhasePath(f, 26)} fill={lunar ? "#b5482a" : "#eceef2"} /></g>
          </g>
          <text x="343" y="80" textAnchor="middle" fontSize="10.5" fill="#cbd5e1">pohled ze Země</text>
        </svg>
      </Stage>
      <Scrub label="Poloha Měsíce" value={f} min={0} max={360} onChange={(v) => { setPlay(false); setF(v); }} playing={play} onPlay={() => setPlay(!play)} display={`${num((f / 360) * 29.53, 1)}. den po novu`} />
      <div className="mt-3"><Stat label="Co právě vidíme" value={solar ? "Zatmění Slunce" : lunar ? "Zatmění Měsíce" : name[0].toUpperCase() + name.slice(1)} color={solar || lunar ? "#ffc45c" : undefined} /></div>
      <Note>{node === "in" ? "Když jsou všechna tři tělesa v přímce, dopadne při novu stín Měsíce na Zemi a při úplňku projde Měsíc zemským stínem. Zčervená, protože k němu dorazí jen světlo ohnuté atmosférou." : "Dráha Měsíce je skloněná o 5°, proto většinou projde nad stínem nebo pod ním. Zatmění tak nenastává každý měsíc, ale jen několikrát do roka."}</Note>
    </>
  );
}

/* ---------- 3. Skleníkový efekt ---------- */
const GREEN = {
  venus: { n: "Venuše", bare: -46, real: 465, trap: 0.93, sky: "#6b4a1c", ground: "#a8591e", gas: "96 % CO₂, 92× vyšší tlak" },
  earth: { n: "Země", bare: -18, real: 15, trap: 0.6, sky: "#123a6b", ground: "#2c6e46", gas: "vodní pára, 0,04 % CO₂" },
  mars: { n: "Mars", bare: -68, real: -63, trap: 0.14, sky: "#4a2a20", ground: "#a34e2c", gas: "95 % CO₂, ale velmi řídká" },
} as const;
type GreenId = keyof typeof GREEN;

function Greenhouse({ body }: { body: BodyId }) {
  const [p, setP] = useState<GreenId>(body in GREEN ? (body as GreenId) : "venus");
  const cv = useRef<HTMLCanvasElement>(null);
  const parts = useRef<{ x: number; y: number; vx: number; vy: number; ir: boolean; bounces: number }[]>([]);
  const acc = useRef(0);
  const g = GREEN[p];
  useEffect(() => { parts.current = []; }, [p]);
  useFrameLoop((dt) => {
    const c = cv.current?.getContext("2d");
    if (!c) return;
    const W = 760, H = 420, top = 130, ground = 365;
    const bg = c.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, "#04081a"); bg.addColorStop(top / H, "#04081a"); bg.addColorStop(top / H + 0.1, g.sky); bg.addColorStop(1, g.sky);
    c.fillStyle = bg; c.fillRect(0, 0, W, H);
    c.fillStyle = g.ground; c.fillRect(0, ground, W, H - ground);
    const warm = c.createLinearGradient(0, ground - 120, 0, ground);
    warm.addColorStop(0, "rgba(255,70,30,0)"); warm.addColorStop(1, `rgba(255,70,30,${0.1 + g.trap * 0.5})`);
    c.fillStyle = warm; c.fillRect(0, ground - 120, W, 120);
    acc.current += dt * 9;
    while (acc.current > 1) { acc.current--; parts.current.push({ x: 40 + Math.random() * 560, y: -20, vx: 46, vy: 190, ir: false, bounces: 0 }); }
    const next: typeof parts.current = [];
    for (const q of parts.current) {
      const py = q.y;
      q.x += q.vx * dt; q.y += q.vy * dt;
      if (!q.ir && q.y >= ground) { q.ir = true; q.y = ground; q.vy = -110; q.vx = (Math.random() - 0.5) * 70; }
      else if (q.ir && q.vy > 0 && q.y >= ground) { q.y = ground; q.vy = -110; q.vx = (Math.random() - 0.5) * 70; q.bounces++; }
      else if (q.ir && q.vy < 0) {
        // skleníkové plyny teplo pohltí a část vyzáří zpět dolů
        const level = top + 40 + ((q.x * 7) % 90);
        if (py > level && q.y <= level && Math.random() < g.trap && q.bounces < 12) { q.vy = 110; q.vx = (Math.random() - 0.5) * 70; }
      }
      if (q.y > -40 && q.x > -20 && q.x < W + 20) next.push(q);
      const l = q.ir ? 0.16 : 0.12;
      c.strokeStyle = q.ir ? "#ff5a3c" : "#ffd98a"; c.lineWidth = q.ir ? 4 : 3; c.lineCap = "round";
      c.beginPath(); c.moveTo(q.x, q.y); c.lineTo(q.x - q.vx * l, q.y - q.vy * l); c.stroke();
    }
    parts.current = next.slice(-260);
    c.font = "500 22px sans-serif"; c.fillStyle = "#e2e8f0"; c.fillText("vesmír", 20, 40); c.fillText("atmosféra", 20, top + 52);
    c.fillStyle = "#fff"; c.fillText("povrch", 20, ground + 36);
  });
  return (
    <>
      <Choice label="Planeta" value={p} onChange={setP} options={[["venus", "Venuše"], ["earth", "Země"], ["mars", "Mars"]]} />
      <Stage><canvas ref={cv} width={760} height={420} className="block w-full" role="img" aria-label={`Skleníkový efekt: ${g.n}`} /></Stage>
      <div className="mt-2 flex gap-4 text-xs text-slate-300">
        <span className="flex items-center gap-1.5"><i className="h-1 w-4 rounded bg-[#ffd98a]" /> sluneční světlo</span>
        <span className="flex items-center gap-1.5"><i className="h-1 w-4 rounded bg-[#ff5a3c]" /> tepelné záření</span>
      </div>
      <div className="mt-3 grid grid-cols-3 gap-2">
        <Stat label="Bez atmosféry" value={`${num(g.bare)} °C`} /><Stat label="Skutečně" value={`${num(g.real)} °C`} color="#ff8a5c" /><Stat label="Rozdíl" value={`+${num(g.real - g.bare)} °C`} />
      </div>
      <Note>{g.n}: {g.gas}. {p === "venus" ? "Téměř všechno teplo se vrací k povrchu, proto je tu tepleji než na Merkuru." : p === "earth" ? "Bez přirozeného skleníkového efektu by oceány zamrzly. Přidáváním CO₂ ho zesilujeme." : "Ačkoli je atmosféra skoro celá z CO₂, je jí tak málo, že teplo neudrží."}</Note>
    </>
  );
}

/* ---------- 4. Bouře ---------- */
function Storms({ body }: { body: BodyId }) {
  const [kind, setKind] = useState<"jupiter" | "saturn">(body === "saturn" ? "saturn" : "jupiter");
  const [speed, setSpeed] = useState(1);
  const [probe, setProbe] = useState<string | null>(null);
  const cv = useRef<HTMLCanvasElement>(null);
  const parts = useRef<{ x: number; y: number; life: number }[]>([]);
  const W = 760, H = 460;
  // Jupiter: střídavé pásy + vír; y shora dolů. Vrací rychlost v m/s.
  const zonal = (y: number) => 95 * Math.sin((y / H) * Math.PI * 5 + 0.4) + 35;
  const CX = 430, CY = 285, AX = 128, AY = 70;
  const field = (x: number, y: number): [number, number] => {
    if (kind === "saturn") {
      const dx = x - W / 2, dy = y - H / 2, r = Math.hypot(dx, dy), th = Math.atan2(dy, dx);
      // proudnice mají tvar r·(1 − a·cos 6θ) = konst.
      const amp = 0.055 * Math.exp(-(((r - 150) / 55) ** 2));
      const v = 22 + 110 * Math.exp(-(((r - 150) / 26) ** 2)) + 100 * Math.exp(-((r / 34) ** 2)) * Math.min(1, r / 14);
      const dr = -amp * 6 * Math.sin(6 * th) * r;
      const len = Math.hypot(dr, r) || 1;
      return [(-Math.sin(th) * r * v + Math.cos(th) * dr * v) / len, (Math.cos(th) * r * v + Math.sin(th) * dr * v) / len];
    }
    const dx = (x - CX) / AX, dy = (y - CY) / AY, r = Math.hypot(dx, dy);
    const swirl = r < 1.75 ? 120 * Math.min(1, r * 1.1) * (r < 1 ? 1 : Math.exp(-((r - 1) ** 2) * 5)) : 0;
    const keep = r < 1.75 ? Math.min(1, Math.max(0, (r - 0.9) / 0.85)) : 1;
    // na jižní polokouli se anticyklona točí proti směru hodin
    const n = r || 1;
    return [zonal(y) * keep + (dy / n) * swirl, -(dx / n) * swirl * (AY / AX) + Math.sin(x * 0.03 + y * 0.05) * 4];
  };
  const color = (x: number, y: number) => {
    if (kind === "saturn") { const r = Math.hypot(x - W / 2, y - H / 2); return r < 45 ? "#ffcf7d" : r < 125 ? "#c98f4e" : r < 180 ? "#ffe7b0" : "#b99a6a"; }
    const r = Math.hypot((x - CX) / AX, (y - CY) / AY);
    if (r < 1.02) return r < 0.5 ? "#e2633d" : "#d0512f";
    const z = zonal(y); return z > 70 ? "#fff0d8" : z > 10 ? "#e8c49a" : z > -30 ? "#b87d52" : "#9a5d3c";
  };
  useEffect(() => {
    parts.current = Array.from({ length: 1500 }, () => ({ x: Math.random() * W, y: Math.random() * H, life: Math.random() * 4 }));
    const c = cv.current?.getContext("2d");
    if (c) { c.fillStyle = "#1c120c"; c.fillRect(0, 0, W, H); }
  }, [kind]);
  useFrameLoop((dt) => {
    const c = cv.current?.getContext("2d");
    if (!c) return;
    c.fillStyle = "rgba(28,18,12,.07)"; c.fillRect(0, 0, W, H);
    c.lineWidth = 2.1;
    for (const p of parts.current) {
      const [u, v] = field(p.x, p.y);
      const x = p.x + u * dt * speed * 0.75, y = p.y + v * dt * speed * 0.75;
      c.strokeStyle = color(p.x, p.y);
      c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(x, y); c.stroke();
      p.x = x; p.y = y; p.life -= dt;
      if (p.life < 0 || x < -5 || x > W + 5 || y < -5 || y > H + 5) { p.x = Math.random() * W; p.y = Math.random() * H; p.life = 2 + Math.random() * 4; }
    }
  });
  const onMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const b = e.currentTarget.getBoundingClientRect();
    const [u, v] = field(((e.clientX - b.left) / b.width) * W, ((e.clientY - b.top) / b.height) * H);
    const s = Math.hypot(u, v);
    setProbe(`${num(s * 3.6)} km/h${kind === "jupiter" ? (Math.abs(u) > Math.abs(v) ? (u > 0 ? ", na východ" : ", na západ") : "") : ""}`);
  };
  return (
    <>
      <Choice label="Bouře" value={kind} onChange={setKind} options={[["jupiter", "Velká rudá skvrna"], ["saturn", "Saturnův šestiúhelník"]]} />
      <Stage><canvas ref={cv} width={W} height={H} className="block w-full cursor-crosshair" onPointerMove={onMove} onPointerLeave={() => setProbe(null)} role="img" aria-label="Animace proudění v atmosféře" /></Stage>
      <Scrub label="Rychlost přehrávání" min={0} max={3} step={0.1} value={speed} onChange={setSpeed} display={`${num(speed, 1)}×`} />
      <div className="mt-3"><Stat label="Vítr pod kurzorem (přibližně)" value={probe ?? "Najeďte na obrázek"} /></div>
      <Note>{kind === "jupiter" ? "Pásy nad skvrnou a pod ní proudí opačným směrem a roztáčejí ji jako ložisko. Protože pod ní není pevnina, která by ji zbrzdila, vydrží staletí." : "Tryskový proud kolem severního pólu se vlní přesně šestkrát na jeden oběh. Vlna se vůči proudu téměř nehýbe, takže tvar šestiúhelníku drží celé desítky let."}</Note>
    </>
  );
}

/* ---------- 5. Prstence a slapy ---------- */
const ROCHE = 2.44;
function Rings({ body }: { body: BodyId }) {
  const host: BodyId = body === "io" || body === "europa" || body === "jupiter" ? "jupiter" : body === "triton" || body === "neptune" ? "neptune" : body === "phobos" ? "mars" : body === "uranus" ? "uranus" : "saturn";
  const [d, setD] = useState(4.2);
  const [t, setT] = useState(0);
  const broken = useRef(0);
  useFrameLoop((dt) => {
    broken.current += ((d < ROCHE ? 1 : 0) - broken.current) * Math.min(1, dt * (d < ROCHE ? 0.9 : 3));
    setT((x) => x + dt);
  });
  const R = 30, cx = 190, cy = 100, flat = 0.42, b = broken.current;
  const stretch = Math.min(0.75, 3.4 / d ** 3);
  const heat = Math.min(100, (1.9 / d) ** 5 * 100);
  const ang = t * 1.6 * (2.5 / d) ** 1.5;
  const bits = Array.from({ length: 150 }, (_, i) => {
    const s = Math.sin(i * 127.1) * 43758.5, f = s - Math.floor(s), s2 = Math.sin(i * 311.7) * 24634.6, f2 = s2 - Math.floor(s2);
    const r = d + (f - 0.5) * 0.55 * b, a = ang + (f2 - 0.5) * Math.PI * 2 * b * b + (2.5 / r) ** 1.5 * t * 0.25 * b * (f - 0.5);
    return { x: cx + Math.cos(a) * r * R, y: cy + Math.sin(a) * r * R * flat, z: Math.sin(a), s: 0.7 + f2 * 1.5 };
  });
  const mx = cx + Math.cos(ang) * d * R, my = cy + Math.sin(ang) * d * R * flat;
  const moon = b < 0.5 && (
    <g transform={`translate(${mx} ${my}) rotate(${(Math.atan2(my - cy, mx - cx)) / RAD})`} opacity={1 - b * 2}>
      <ellipse rx={7.5 * (1 + stretch)} ry={7.5 * (1 - stretch * 0.4)} fill={`color-mix(in srgb, #ff5a2a ${heat}%, #d6dae2)`} />
    </g>
  );
  return (
    <>
      <Stage>
        <svg viewBox="0 0 380 200" className="block w-full" role="img" aria-label={d < ROCHE ? "Měsíc se rozpadl na prstenec" : "Měsíc obíhá planetu"}>
          <defs><radialGradient id="rp" cx=".35" cy=".3"><stop offset="0" stopColor={bodyColor(host)} /><stop offset="1" stopColor={bodyColor(host)} stopOpacity=".25" /></radialGradient></defs>
          {b > 0.03 && bits.filter((p) => p.z < 0).map((p, i) => <circle key={i} cx={p.x} cy={p.y} r={p.s} fill="#e8dcc0" opacity={Math.min(1, b * 2)} />)}
          {Math.sin(ang) < 0 && moon}
          <circle cx={cx} cy={cy} r={R} fill="#0a1024" /><circle cx={cx} cy={cy} r={R} fill="url(#rp)" />
          <ellipse cx={cx} cy={cy} rx={ROCHE * R} ry={ROCHE * R * flat} fill="none" stroke="#ff8a5c" strokeDasharray="4 4" strokeOpacity=".8" />
          {b > 0.03 && bits.filter((p) => p.z >= 0).map((p, i) => <circle key={i} cx={p.x} cy={p.y} r={p.s} fill="#f4ead2" opacity={Math.min(1, b * 2)} />)}
          {Math.sin(ang) >= 0 && moon}
          <text x={cx} y="192" textAnchor="middle" fontSize="11" fill="#ffb08a">přerušovaně Rocheova mez</text>
        </svg>
      </Stage>
      <Scrub label="Vzdálenost měsíce od planety" min={1.5} max={5.8} step={0.02} value={d} onChange={setD} display={`${num(d, 1)} poloměru`} />
      <div className="mt-3 grid grid-cols-2 gap-2">
        <Stat label="Stav" value={d < ROCHE ? "Roztrhán na prstenec" : d < 3.1 ? "Silně deformovaný" : "Drží pohromadě"} color={d < ROCHE ? "#ff8a5c" : undefined} />
        <Stat label="Slapový ohřev" value={d < ROCHE ? "–" : heat > 12 ? "silný (jako Io)" : heat > 2.5 ? "střední (jako Europa)" : "slabý"} />
      </div>
      <Note>Přivrácenou stranu měsíce táhne planeta víc než odvrácenou. Uvnitř Rocheovy meze ten rozdíl překoná soudržnost měsíce a trosky se rozprostřou do prstence. Kousek za ní měsíc přežije, ale neustálé hnětení mu zahřívá nitro. Proto má Io sopky a Europa tekutý oceán.</Note>
    </>
  );
}

/* ---------- 6. Porovnání velikostí ---------- */
const ALL: BodyId[] = ["sun", ...PLANETS, ...MOONS];
const texOf = (id: BodyId) => {
  if (id === "sun") return null;
  if (isMoon(id)) return `/textures/${id === "moon" ? "moon_2k" : MOON_CFG[id].texture}.webp`;
  return `/textures/${PLANET_CFG[id].texture}_2k.webp`;
};
function Ball({ id, r, x, y }: { id: BodyId; r: number; x: number; y: number }) {
  const uid = useId(), tex = texOf(id);
  return (
    <g transform={`translate(${x} ${y})`}>
      <defs>
        <clipPath id={`c${uid}`}><circle r={r} /></clipPath>
        <radialGradient id={`g${uid}`} cx=".36" cy=".32" r=".75"><stop offset=".25" stopColor="#000" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity={id === "sun" ? 0.15 : 0.82} /></radialGradient>
      </defs>
      <circle r={r} fill={bodyColor(id)} />
      {tex && r > 1.5 && <image href={tex} x={-r * 2} y={-r} width={r * 4} height={r * 2} preserveAspectRatio="none" clipPath={`url(#c${uid})`} />}
      <circle r={r} fill={`url(#g${uid})`} />
    </g>
  );
}
function Compare({ body }: { body: BodyId }) {
  const [a, setA] = useState<BodyId>(body === "earth" ? "jupiter" : body);
  const [b, setB] = useState<BodyId>("earth");
  const ra = bodyRadiusKm(a), rb = bodyRadiusKm(b);
  const W = 380, H = 220, gap = 14;
  // obě koule se musí vejít vedle sebe; velké Slunce necháme přetéct vlevo, aby malé těleso zůstalo vidět
  const k = Math.min(96 / Math.max(ra, rb), (W - 30 - gap) / (2 * (ra + rb)));
  const ratio = Math.max(ra, rb) / Math.min(ra, rb);
  const over = ratio > 40 ? 3 : 1;
  const A = ra * k * over, B = rb * k * over;
  const total = 2 * A + gap + 2 * B;
  const x0 = over > 1 ? (A > B ? W - 60 - 2 * A - gap : 60 - 2 * A) : (W - total) / 2;
  const [big, small] = ra >= rb ? [a, b] : [b, a];
  const select = (v: BodyId, set: (x: BodyId) => void, label: string) => (
    <label className="text-xs text-slate-400">{label}
      <select value={v} onChange={(e) => set(e.target.value as BodyId)} className="mt-1 block w-full rounded-lg border border-white/10 bg-slate-900 px-2.5 py-2 text-sm text-white">
        {ALL.map((id) => <option key={id} value={id}>{bodyName(id)}</option>)}
      </select>
    </label>
  );
  return (
    <>
      <div className="mb-3 grid grid-cols-2 gap-2">{select(a, setA, "První těleso")}{select(b, setB, "Druhé těleso")}</div>
      <Stage>
        <svg viewBox={`0 0 ${W} ${H}`} className="block w-full" role="img" aria-label={`${bodyName(a)} a ${bodyName(b)} ve skutečném poměru`}>
          <Ball id={a} r={A} x={x0 + A} y={H / 2} /><Ball id={b} r={Math.max(B, 0.6)} x={x0 + 2 * A + gap + B} y={H / 2} />
        </svg>
      </Stage>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <Stat label="Poměr průměrů" value={ra === rb ? "stejné" : `${num(ratio, ratio < 10 ? 2 : 0)} : 1`} />
        <Stat label={`Do tělesa ${bodyName(big)} by se vešlo`} value={ra === rb ? "1×" : `${num(ratio ** 3, ratio < 3 ? 1 : 0)}× ${bodyName(small)}`} />
      </div>
      <Note>{bodyName(a)} má průměr {num(ra * 2)} km, {bodyName(b)} {num(rb * 2)} km. Stejné poměry uvidíte i ve 3D scéně, když nahoře přepnete měřítko na skutečné velikosti.</Note>
    </>
  );
}

export function PhenomenaVisualizer({ demo, body }: { demo: DemoId; body: BodyId }) {
  switch (demo) {
    case "seasons": return <Seasons body={body} />;
    case "eclipses": return <Eclipses />;
    case "greenhouse": return <Greenhouse body={body} />;
    case "storms": return <Storms body={body} />;
    case "rings": return <Rings body={body} />;
    case "compare": return <Compare body={body} />;
  }
}
