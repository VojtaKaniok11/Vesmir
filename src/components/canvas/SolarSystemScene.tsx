"use client";
import { PerformanceMonitor } from "@react-three/drei";
import { Canvas, useFrame } from "@react-three/fiber";
import { Bloom, ChromaticAberration, EffectComposer, ToneMapping, Vignette } from "@react-three/postprocessing";
import { ToneMappingMode, type ChromaticAberrationEffect } from "postprocessing";
import { useRef, useState } from "react";
import { PerspectiveCamera, Vector2, Vector3 } from "three";
import { EARTH_LAYERS } from "@/data/atmosphereLayers";
import { PLANE_PARTS } from "@/data/planeParts";
import { MOONS, MOON_CFG, PLANETS, bodyColor, isMoon, type BodyId } from "@/data/bodies";
import { EARTH_KM, sim, stepSimulation } from "@/lib/sim";
import { useSimulationStore } from "@/store/useSimulationStore";
import { CameraController, measureAltitude } from "./CameraController";
import { EarthAtmosphereLayer, horizon, horizonPoint } from "./EarthAtmosphereLayer";
import { Planet } from "./Planet";
import { Starfield } from "./Starfield";
import { Sun } from "./Sun";

/** Posouvá čas a několikrát za sekundu zrcadlí hodnoty do UI. */
function SimulationDriver() {
  const last = useRef(0);
  useFrame(({ camera }, dt) => {
    const s = useSimulationStore.getState();
    stepSimulation(Math.min(dt, 0.1), s.speed, s.playing, s.scale === "true", !s.selected || s.selected === "sun" ? null : isMoon(s.selected) ? MOON_CFG[s.selected].parent : s.selected);
    sim.fps += (1 / Math.max(dt, 1e-3) - sim.fps) * 0.05;
    if (sim.clock - last.current > 0.12) {
      last.current = sim.clock;
      const a = measureAltitude(camera.position, s.selected, s.view);
      s.set({ date: sim.time, altitudeKm: a.km, altitudeBody: a.body, ready: true });
    }
  }, -3);
  return null;
}

const BODIES: BodyId[] = ["sun", ...PLANETS];
type Side = "ne" | "nw" | "se" | "sw";
const SIDES: Side[] = ["ne", "nw", "se", "sw"];

/** Promítá 3D polohy na HTML štítky bez překreslování Reactu. */
function LabelProjector() {
  const v = new Vector3(), w = new Vector3();
  const reticle = useRef({ target: null as BodyId | null, arrived: -10 });
  const cands: { key: string; pos: Vector3; self: BodyId | null; x: number; y: number; r: number; prio: number; opacity: number }[] = [];
  const boxes: [number, number, number, number][] = [];
  useFrame(({ camera, size }) => {
    const cam = camera as PerspectiveCamera;
    const s = useSimulationStore.getState();
    const f = size.height / 2 / Math.tan((cam.fov * Math.PI) / 360);
    const craft = s.view === "plane" || s.view === "flyby" || s.view === "iss";
    const system = s.selected ? (isMoon(s.selected) ? MOON_CFG[s.selected].parent : s.selected) : null;

    const hidden = (p: Vector3, self: BodyId | null) => {
      const d = cam.position.distanceTo(p);
      w.copy(p).sub(cam.position).divideScalar(d);
      return BODIES.some((id) => {
        if (id === self) return false;
        const b = sim.bodies[id];
        const dx = b.pos.x - cam.position.x, dy = b.pos.y - cam.position.y, dz = b.pos.z - cam.position.z;
        const t = dx * w.x + dy * w.y + dz * w.z;
        return t > 0 && t < d && dx * dx + dy * dy + dz * dz - t * t < b.radius * b.radius * 0.998;
      });
    };
    /** self = těleso, kterému štítek patří; occlude = řešit zákryt jinými tělesy */
    const place = (key: string, p: Vector3, offset: number, opacity: number, self: BodyId | null, occlude = true, below = Infinity) => {
      const el = sim.labels.get(key);
      if (!el) return below;
      let o = opacity;
      v.copy(p).applyMatrix4(cam.matrixWorldInverse);
      const front = v.z < 0;
      v.applyMatrix4(cam.projectionMatrix);
      const x = ((v.x + 1) / 2) * size.width, y = Math.min(((1 - v.y) / 2) * size.height, below);
      if (!front || x < -80 || x > size.width + 80 || y < -40 || y > size.height + 60) o = 0;
      if (o > 0 && occlude && hidden(p, self)) o = 0;
      const cur = Number(el.dataset.o ?? 0);
      const n = Math.abs(o - cur) < 0.01 ? o : cur + (o - cur) * 0.18;
      el.dataset.o = String(n);
      el.style.opacity = String(n);
      const on = o > 0 ? "1" : "0"; // spouští CSS animaci odhalení štítku
      if (el.dataset.on !== on) el.dataset.on = on;
      el.style.visibility = n < 0.02 ? "hidden" : "visible";
      if (front) el.style.transform = `translate3d(${x.toFixed(1)}px,${(y - offset).toFixed(1)}px,0)`;
      return y;
    };
    const px = (r: number, d: number) => (d > r ? (r / Math.sqrt(d * d - r * r)) * f : 1e4);
    const r0 = (id: BodyId) => px(sim.bodies[id].radius, cam.position.distanceTo(sim.bodies[id].pos));

    const radius = (key: string, r: number) => {
      const el = sim.labels.get(key);
      if (!el) return;
      const q = Math.min(r, 400).toFixed(0);
      if (el.dataset.r !== q) { el.dataset.r = q; el.style.setProperty("--r", `${q}px`); }
    };
    // štítky těles: nejdřív kandidáti, pak rozmístění bez překryvů
    cands.length = 0;
    const add = (id: BodyId, opacity: number, prio: number) => {
      const b = sim.bodies[id];
      const r = px(b.radius, cam.position.distanceTo(b.pos));
      radius(id, r);
      v.copy(b.pos).applyMatrix4(cam.matrixWorldInverse);
      if (opacity > 0 && v.z < 0 && !hidden(b.pos, id)) {
        v.applyMatrix4(cam.projectionMatrix);
        cands.push({ key: id, pos: b.pos, self: id, x: ((v.x + 1) / 2) * size.width, y: ((1 - v.y) / 2) * size.height, r: Math.min(r, 400), prio: prio + (s.hovered === id ? 1e6 : 0) + r, opacity });
      } else place(id, b.pos, 0, 0, id);
    };
    for (const id of BODIES) add(id, s.labels && !craft && !(s.selected === id && r0(id) > 60) && r0(id) < size.height * 0.45 ? 1 : 0, id === "sun" ? 2000 : 1000);
    for (const id of MOONS) {
      const parent = MOON_CFG[id].parent, p = sim.bodies[parent];
      const near = cam.position.distanceTo(p.pos) / p.radius < 30;
      add(id, s.labels && !craft && near && system === parent && s.selected !== id && r0(id) < size.height * 0.4 ? 0.95 : 0, 0);
    }
    // díly rozloženého letadla jdou stejným rozmisťováním, aby se jejich štítky nepřekrývaly
    PLANE_PARTS.forEach((part, i) => {
      const pp = sim.planeParts[i];
      const key = `part-${part.id}`;
      radius(key, 5);
      // Země se za snímek posune o stovky metrů, proto polohu dílu skládáme z aktuální polohy letadla
      if (pp) pp.pos.copy(pp.local).multiplyScalar(sim.bodies.earth.radius / (EARTH_KM * 1000)).applyQuaternion(sim.plane.frame).add(sim.plane.pos);
      const on = !!pp && pp.e > 0.75 && s.view === "plane";
      if (on) v.copy(pp.pos).applyMatrix4(cam.matrixWorldInverse);
      if (on && v.z < 0) {
        v.applyMatrix4(cam.projectionMatrix);
        cands.push({ key, pos: pp.pos, self: null, x: ((v.x + 1) / 2) * size.width, y: ((1 - v.y) / 2) * size.height, r: 5, prio: 5000 - i + (s.hovered === key ? 1e6 : 0), opacity: 1 });
      } else place(key, pp ? pp.pos : sim.plane.pos, 0, 0, null, false);
    });
    cands.sort((p, q) => q.prio - p.prio);
    boxes.length = 0;
    for (const c of cands) {
      const el = sim.labels.get(c.key);
      if (!el) continue;
      const body = el.querySelector<HTMLElement>(".tag-body");
      // rozměry štítku měříme jen občas, čtení layoutu každý snímek by brzdilo
      if (body && (!el.dataset.w || sim.clock - Number(el.dataset.mt) > 3)) {
        el.dataset.w = String(body.offsetWidth + 14);
        el.dataset.h = String(body.offsetHeight + 14);
        el.dataset.mt = String(sim.clock);
      }
      const w = Number(el.dataset.w), h = Number(el.dataset.h), d = c.r * 0.7071 + 2;
      const prev = el.dataset.side as Side | undefined;
      let chosen: Side | null = null;
      for (const side of prev ? [prev, ...SIDES] : SIDES) {
        const bx = side[1] === "e" ? c.x + d : c.x - d - w, by = side[0] === "n" ? c.y - d - h : c.y + d;
        if (!boxes.some((o) => bx < o[0] + o[2] && bx + w > o[0] && by < o[1] + o[3] && by + h > o[1])) {
          chosen = side;
          boxes.push([bx, by, w, h]);
          break;
        }
      }
      if (chosen && chosen !== prev) el.dataset.side = chosen;
      place(c.key, c.pos, 0, chosen ? c.opacity : 0, c.self, false);
    }

    // poloha vybraného tělesa na obrazovce, aby se titulek mohl postavit vedle něj do tmy
    if (s.selected) {
      const b = sim.bodies[s.selected];
      v.copy(b.pos).applyMatrix4(cam.matrixWorldInverse);
      const front = v.z < 0;
      v.applyMatrix4(cam.projectionMatrix);
      Object.assign(sim.camFx, { sx: ((v.x + 1) / 2) * size.width, sy: ((1 - v.y) / 2) * size.height, sr: r0(s.selected), sOn: front });
    } else sim.camFx.sOn = false;

    // zaměřovač: kříží se nad tělesem pod kurzorem a „zamkne“ cíl na konci přeletu
    const fx = sim.camFx, rt = reticle.current;
    if (fx.t < 1) rt.arrived = sim.clock;
    const hov = sim.hovered && sim.hovered in sim.bodies && sim.hovered !== s.selected ? (sim.hovered as BodyId) : null;
    const lock = s.view === "body" && s.selected && fx.t > 0.55 && sim.clock - rt.arrived < 1.6 ? s.selected : null;
    const target = craft ? null : hov ?? lock;
    const ret = sim.labels.get("reticle");
    if (ret) {
      const b = target ? sim.bodies[target] : null;
      const r = b ? px(b.radius, cam.position.distanceTo(b.pos)) : 0;
      const show = !!b && r < size.height * 0.42 && (lock !== target || sim.clock - rt.arrived < 1.1);
      if (b) {
        ret.style.setProperty("--s", `${Math.max(r + 9, 13).toFixed(1)}px`);
        ret.style.setProperty("--c", bodyColor(target!));
      }
      if (target !== rt.target && target) {
        (ret.firstElementChild as HTMLElement | null)?.animate(
          [{ transform: "scale(2.2) rotate(45deg)", opacity: 0 }, { transform: "scale(1) rotate(0deg)", opacity: 1 }],
          { duration: 520, easing: "cubic-bezier(.16,.9,.24,1)" },
        );
      }
      rt.target = target;
      place("reticle", b ? b.pos : sim.bodies.sun.pos, 0, show ? 1 : 0, target, false);
    }
    const eR = sim.bodies.earth.radius;
    const dp = (cam.position.distanceTo(sim.plane.pos) / eR) * EARTH_KM;
    const di = (cam.position.distanceTo(sim.iss.pos) / eR) * EARTH_KM;
    // letadlo a ISS mají stejný štítek jako tělesa; poloměr odhadneme z velikosti modelu na obrazovce
    // štítek míří doleva, vpravo bývá karta s vysvětlením vrstvy atmosféry
    for (const k of ["plane", "iss"]) { const el = sim.labels.get(k); if (el && el.dataset.side !== "nw") el.dataset.side = "nw"; }
    radius("plane", 4 + Math.min(90, 6 / dp));
    radius("iss", 4 + Math.min(90, 8 / di));
    sim.planeDistKm = dp;
    const planeOn = s.labels && dp < 900 && sim.earthAlt < 900 && sim.planeExplode < 0.05;
    place("plane", sim.plane.pos, 0, planeOn ? 1 : 0, null);
    // obdélník štítku letadla (míří vlevo nahoru), aby se mu popisek vrstvy vyhnul
    let planeBox: [number, number, number, number] | null = null;
    const pel = sim.labels.get("plane");
    v.copy(sim.plane.pos).applyMatrix4(cam.matrixWorldInverse);
    if (planeOn && pel && v.z < 0) {
      v.applyMatrix4(cam.projectionMatrix);
      const body = pel.querySelector<HTMLElement>(".tag-body");
      if (body && (!pel.dataset.w || sim.clock - Number(pel.dataset.mt) > 3)) {
        pel.dataset.w = String(body.offsetWidth + 14);
        pel.dataset.h = String(body.offsetHeight + 14);
        pel.dataset.mt = String(sim.clock);
      }
      const x = ((v.x + 1) / 2) * size.width, y = ((1 - v.y) / 2) * size.height, d = (4 + Math.min(90, 6 / dp)) * 0.7071 + 2;
      const w = Number(pel.dataset.w), h = Number(pel.dataset.h);
      planeBox = [x - d - w, y - d - h, w, h];
    }
    place("iss", sim.iss.pos, 0, s.labels && di < 4500 && sim.earthAlt < 4000 && s.view !== "plane" ? 1 : 0, null);

    // vrstvy atmosféry: svislá závorka od spodní do horní hranice vrstvy, popisek připojený k jejímu středu
    const half = Math.atan(Math.tan((cam.fov * Math.PI) / 360) * cam.aspect);
    const az = -half * 0.8; // u levého okraje, mimo letadlo uprostřed záběru
    const toScreen = (km: number) => {
      horizonPoint(km, az, w).multiplyScalar(eR).add(sim.bodies.earth.pos).applyMatrix4(cam.matrixWorldInverse);
      const front = w.z < 0;
      w.applyMatrix4(cam.projectionMatrix);
      return { x: ((w.x + 1) / 2) * size.width, y: ((1 - w.y) / 2) * size.height, front };
    };
    let prevText = Infinity; // z velké výšky jsou hladiny těsně u sebe, texty proto rozestoupíme
    for (const l of EARTH_LAYERS) {
      const el = sim.labels.get(`layer-${l.id}`);
      if (!el) continue;
      const lo = toScreen(Math.max(0.2, l.from)), hi = toScreen(Math.min(l.to, 2500));
      const top = Math.max(hi.y, -30), bot = Math.min(lo.y, size.height + 30);
      const mid = (Math.max(top, 0) + Math.min(bot, size.height)) / 2;
      let text = Math.max(mid, 90); // pod horní lištou
      if (planeBox && lo.x + 20 < planeBox[0] + planeBox[2] && lo.x + 260 > planeBox[0] && text + 16 > planeBox[1] && text - 16 < planeBox[1] + planeBox[3]) {
        // překážel by štítku letadla: posuneme ho pod něj, případně nad něj
        const below = planeBox[1] + planeBox[3] + 22, above = planeBox[1] - 22;
        text = above >= 90 ? above : below;
      }
      prevText = text;
      let o = horizon.opacity > 0.4 && lo.front && hi.front && bot > top && text > 70 && lo.x > -50 ? horizon.opacity : 0;
      // vidět je jen vrstva, ve které právě jsme; v rozloženém pohledu na letadlo žádná
      const inside = sim.earthAlt >= l.from && sim.earthAlt < l.to;
      if (!s.layers || !inside || sim.planeExplode > 0.02) o = 0;
      const cur = Number(el.dataset.o ?? 0);
      const n = Math.abs(o - cur) < 0.01 ? o : cur + (o - cur) * 0.18;
      el.dataset.o = String(n);
      el.style.opacity = String(n);
      el.style.visibility = n < 0.02 ? "hidden" : "visible";
      const on = o > 0 ? "1" : "0";
      if (el.dataset.on !== on) el.dataset.on = on;
      const here = sim.earthAlt >= l.from && sim.earthAlt < l.to ? "1" : "0";
      if (el.dataset.here !== here) el.dataset.here = here;
      if (n < 0.02) continue;
      const h = Math.max(1, bot - top), ty = text - top, my = mid - top;
      el.style.transform = `translate3d(${lo.x.toFixed(1)}px,${top.toFixed(1)}px,0)`;
      el.style.setProperty("--h", `${h.toFixed(1)}px`);
      el.style.setProperty("--ty", `${ty.toFixed(1)}px`);
      const path = el.querySelector("path");
      const d = `M8 ${my.toFixed(1)} H13 V${ty.toFixed(1)} H20`;
      if (path && path.getAttribute("d") !== d) path.setAttribute("d", d);
    }
  }, -1);
  return null;
}

/** Při rychlém přibližování se okraje obrazu barevně rozostří jako u objektivu v pohybu. */
function SpeedAberration() {
  const ref = useRef<ChromaticAberrationEffect>(null);
  const offset = useRef(new Vector2());
  useFrame(() => {
    const e = ref.current;
    if (!e) return;
    const fx = sim.camFx;
    const k = Math.min(1, Math.max(0, Math.abs(fx.zoom) - 0.8) / 5 + Math.max(0, fx.turn - 1.2) / 8);
    e.offset.set(0.0035 * k, 0.0022 * k);
  });
  return <ChromaticAberration ref={ref} offset={offset.current} radialModulation modulationOffset={0.25} />;
}

export default function SolarSystemScene() {
  // slabší grafika dostane méně pixelů, výkonná až 1,75× hustotu
  const [dpr, setDpr] = useState(1.5);
  return (
    <Canvas
      gl={{ logarithmicDepthBuffer: true, antialias: true, powerPreference: "high-performance" }}
      camera={{ near: 0.0001, far: 100000, fov: 45, position: [0, 30000, 30000] }}
      dpr={Math.min(dpr, typeof window === "undefined" ? 1 : window.devicePixelRatio)}
      flat
      onCreated={({ gl }) => gl.setClearColor("#010207")}
    >
      <SimulationDriver />
      <CameraController />
      <LabelProjector />
      <ambientLight intensity={0.12} color="#b9ccff" />
      <Starfield />
      <Sun />
      {PLANETS.map((id) => <Planet key={id} id={id} />)}
      <EarthAtmosphereLayer />
      <PerformanceMonitor onIncline={() => setDpr((d) => Math.min(1.75, d + 0.25))} onDecline={() => setDpr((d) => Math.max(0.75, d - 0.25))} flipflops={4} />
      <EffectComposer multisampling={4}>
        <Bloom mipmapBlur luminanceThreshold={1.05} luminanceSmoothing={0.25} intensity={0.75} radius={0.72} />
        <SpeedAberration />
        <ToneMapping mode={ToneMappingMode.NEUTRAL} />
        <Vignette eskil={false} offset={0.22} darkness={0.42} />
      </EffectComposer>
    </Canvas>
  );
}

if (process.env.NODE_ENV === "development" && typeof window !== "undefined") {
  // pro ladění z konzole
  Object.assign(window, { __planety: { sim, store: useSimulationStore } });
}
