"use client";
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import { Euler, PerspectiveCamera, Quaternion, Vector3 } from "three";
import { MOONS, MOON_CFG, PLANETS, PLANET_CFG, isMoon, type BodyId } from "@/data/bodies";
import { EARTH_KM, placePlaneInDaylight, placeStationInDaylight, sim, stepSimulation } from "@/lib/sim";
import { useSimulationStore, type View } from "@/store/useSimulationStore";

/**
 * Vlastní kamerový rig místo OrbitControls: kamera je popsaná úhly a vzdáleností vůči pohybujícímu se
 * cíli, zoom je úměrný výšce nad povrchem (od miliard km po desítky metrů) a při sestupu k Zemi se
 * pohled sám zvedá od nadiru k obzoru.
 */
interface Focus {
  pos: Vector3;
  frame: Quaternion | null;
  /** jednotka vzdálenosti rigu: poloměr tělesa, u letadla a ISS metr */
  unit: number;
  surface: number;
  min: number;
  max: number;
  tiltable: boolean;
}

const CLICK_PX = 5;
const CLICK_MS = 450;
const IDENT = new Quaternion();
const ORIGIN = new Vector3();
const X = new Vector3(1, 0, 0);
const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const ease = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);
const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
const direction = (yaw: number, pitch: number, out: Vector3) =>
  out.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch));

const isCraft = (v: View) => v === "plane" || v === "flyby" || v === "iss";

function getFocus(view: View, selected: BodyId | null): Focus {
  if (isCraft(view)) {
    const craft = view === "iss" ? sim.iss : sim.plane;
    const meter = sim.bodies.earth.radius / (EARTH_KM * 1000);
    return { pos: craft.pos, frame: craft.frame, unit: meter, surface: 0, min: view === "iss" ? 75 : 50, max: 4e7, tiltable: false };
  }
  if (selected) {
    const b = sim.bodies[selected];
    const min =
      selected === "earth" ? 1 + 1.6 / EARTH_KM
      : selected === "sun" ? 1.25
      : isMoon(selected) ? (MOON_CFG[selected].irregular ? 1.5 : 1.03)
      : PLANET_CFG[selected].flatten ? 1.12 : 1.02;
    return { pos: b.pos, frame: null, unit: b.radius, surface: 1, min, max: 45000 / b.radius, tiltable: selected === "earth" };
  }
  return { pos: ORIGIN, frame: null, unit: 1, surface: 0, min: sim.bodies.sun.radius * 1.4, max: 48000, tiltable: false };
}

/** Co je pod kurzorem. Malá tělesa mají toleranci kolem sebe, aby šla trefit i z dálky. */
function pick(cam: PerspectiveCamera, el: HTMLElement, clientX: number, clientY: number): string | null {
  const rect = el.getBoundingClientRect();
  const mx = clientX - rect.left, my = clientY - rect.top;
  const f = rect.height / 2 / Math.tan((cam.fov * Math.PI) / 360);
  const p = new Vector3();
  const selected = useSimulationStore.getState().selected;
  let best: string | null = null, bestDepth = Infinity;
  const test = (id: string, pos: Vector3, radius: number, slop: number) => {
    p.copy(pos).applyMatrix4(cam.matrixWorldInverse);
    if (p.z > 0) return;
    const d = p.length();
    p.applyMatrix4(cam.projectionMatrix);
    const pr = d > radius ? (radius / Math.sqrt(d * d - radius * radius)) * f : 1e9;
    const off = Math.hypot(((p.x + 1) / 2) * rect.width - mx, ((1 - p.y) / 2) * rect.height - my);
    if (off > Math.max(pr, slop)) return;
    const depth = d - radius + (off > pr ? 1e5 + off * 100 : 0); // přímý zásah má přednost
    if (depth < bestDepth) { bestDepth = depth; best = id; }
  };
  test("sun", sim.bodies.sun.pos, sim.bodies.sun.radius, 12);
  for (const id of PLANETS) test(id, sim.bodies[id].pos, sim.bodies[id].radius, 15);
  const system = selected && (isMoon(selected) ? MOON_CFG[selected].parent : selected);
  for (const id of MOONS) if (MOON_CFG[id].parent === system) test(id, sim.bodies[id].pos, sim.bodies[id].radius, 12);
  if (sim.earthAlt < 3000) {
    const R = sim.bodies.earth.radius;
    // letadlo a ISS jsou vždy „před“ Zemí, proto záporná hloubka
    for (const [id, craft, r] of [["plane", sim.plane, 30], ["iss", sim.iss, 50]] as const) {
      const before = bestDepth;
      bestDepth = Infinity;
      const prev: string | null = best;
      test(id, craft.pos, (R * r) / (EARTH_KM * 1000), 20);
      if (bestDepth === Infinity) { bestDepth = before; best = prev; }
    }
  }
  return best;
}

export function CameraController() {
  const { camera, gl, size } = useThree();
  const rig = useRef({
    yaw: 0.6, pitch: 0.61, dist: 30000, gYaw: 0.6, gPitch: 0.61, gDist: 21000,
    pan: new Vector3(), gPan: new Vector3(), lookX: 0, lookY: 0, gLookX: 0, gLookY: 0,
    flight: -1, t: 1, dur: 1, d0: new Vector3(), len0: 1, q0: new Quaternion(), shift: 0,
    // filmové efekty: rozšíření zorného pole při rychlém letu
    explode: false,
    fovAmp: 0, lnPrev: NaN, qPrev: new Quaternion(), zoomRate: 0, turnRate: 0, fovKick: 0,
  });
  const tmp = useRef({ dir: new Vector3(), q: new Quaternion(), q2: new Quaternion(), q3: new Quaternion(), e: new Euler(0, 0, 0, "YXZ"), v: new Vector3() });

  /* ---------- vstup ---------- */
  useEffect(() => {
    const el = gl.domElement;
    const cam = camera as PerspectiveCamera;
    const r = rig.current;
    const store = useSimulationStore;
    const ptrs = new Map<number, { x: number; y: number }>();
    const axis = new Vector3();
    let down: { x: number; y: number; t: number; moved: boolean; button: number } | null = null;
    let pinch = 0, lastHover = 0;

    const focus = () => { const s = store.getState(); return getFocus(s.view, s.selected); };
    const zoomBy = (k: number) => {
      const f = focus();
      r.gDist = clamp(f.surface + Math.max(r.gDist - f.surface, 1e-7) * k, f.min, f.max);
    };
    const drag = (dx: number, dy: number, secondary: boolean) => {
      if (secondary && !store.getState().selected) {
        const k = (r.gDist * 2 * Math.tan((cam.fov * Math.PI) / 360)) / el.clientHeight;
        r.gPan.addScaledVector(axis.set(1, 0, 0).applyQuaternion(cam.quaternion), -dx * k);
        r.gPan.addScaledVector(axis.set(0, 1, 0).applyQuaternion(cam.quaternion), dy * k);
        r.gPan.clampLength(0, 16000);
      } else if (secondary) {
        // u tělesa pravé tlačítko otáčí hlavou
        r.gLookX = clamp(r.gLookX + dx * 0.0022, -1.4, 1.4);
        r.gLookY = clamp(r.gLookY + dy * 0.0022, -0.9, 0.9);
      } else {
        // těsně nad povrchem musí stejný tah pohnout kamerou jen o zlomek stupně
        const alt = focus().surface ? Math.max(0, r.gDist - 1) : 1;
        const k = 0.0052 * Math.min(1, 0.0006 + alt * 0.9);
        r.gYaw -= dx * k;
        r.gPitch = clamp(r.gPitch + dy * k, -1.55, Math.PI / 2);
      }
    };
    const activate = (id: string) => {
      const s = store.getState();
      if (id === "plane" || id === "iss") { if (s.view !== id) s.setView(id); return; }
      if (id === "earth" && isCraft(s.view)) return;
      if (s.selected !== id || s.view !== "body") s.select(id as BodyId);
      else if (s.drawer === "closed") s.set({ drawer: "open" });
    };

    const onDown = (e: PointerEvent) => {
      ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
      try { el.setPointerCapture(e.pointerId); } catch { /* ukazatel už nemusí existovat */ }
      if (ptrs.size === 1) down = { x: e.clientX, y: e.clientY, t: performance.now(), moved: false, button: e.button };
      else {
        if (down) down.moved = true;
        const [a, b] = [...ptrs.values()];
        pinch = Math.hypot(a.x - b.x, a.y - b.y);
      }
    };
    const onMove = (e: PointerEvent) => {
      const p = ptrs.get(e.pointerId);
      if (!p) {
        const now = performance.now();
        if (e.pointerType !== "mouse" || now - lastHover < 40) return;
        lastHover = now;
        const h = pick(cam, el, e.clientX, e.clientY);
        if (h !== sim.hovered) {
          sim.hovered = h;
          store.getState().set({ hovered: h });
          el.style.cursor = h ? "pointer" : "grab";
        }
        return;
      }
      const dx = e.clientX - p.x, dy = e.clientY - p.y;
      p.x = e.clientX; p.y = e.clientY;
      if (ptrs.size >= 2) {
        const [a, b] = [...ptrs.values()];
        const n = Math.hypot(a.x - b.x, a.y - b.y);
        if (pinch > 0 && n > 0) zoomBy(Math.pow(pinch / n, 1.5));
        pinch = n;
        return;
      }
      if (!down) return;
      const secondary = down.button === 2 || e.shiftKey;
      if (!down.moved) {
        if (Math.hypot(e.clientX - down.x, e.clientY - down.y) < CLICK_PX) return;
        down.moved = true;
        el.style.cursor = "grabbing";
        drag(e.clientX - down.x, e.clientY - down.y, secondary);
      } else drag(dx, dy, secondary);
    };
    const onUp = (e: PointerEvent) => {
      ptrs.delete(e.pointerId);
      pinch = 0;
      if (!down || ptrs.size) return;
      // čistý klik = krátký stisk levého tlačítka bez posunu; cokoli jiného planetu nevybere
      if (e.type === "pointerup" && !down.moved && down.button === 0 && performance.now() - down.t < CLICK_MS) {
        const hit = pick(cam, el, e.clientX, e.clientY);
        if (hit) activate(hit);
      }
      down = null;
      el.style.cursor = sim.hovered ? "pointer" : "grab";
    };
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      zoomBy(Math.exp(clamp(e.deltaY * (e.deltaMode === 1 ? 30 : 1), -240, 240) * 0.0014));
    };
    const onCtx = (e: Event) => e.preventDefault();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (!document.querySelector("[data-lightbox]")) store.getState().back();
      } else if (e.code === "Space" && !/INPUT|BUTTON|SELECT|TEXTAREA/.test((e.target as HTMLElement).tagName)) {
        e.preventDefault();
        store.getState().togglePlay();
      }
    };
    el.style.cursor = "grab";
    el.style.touchAction = "none";
    el.addEventListener("pointerdown", onDown);
    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerup", onUp);
    el.addEventListener("pointercancel", onUp);
    el.addEventListener("wheel", onWheel, { passive: false });
    el.addEventListener("contextmenu", onCtx);
    window.addEventListener("keydown", onKey);
    return () => {
      el.removeEventListener("pointerdown", onDown);
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerup", onUp);
      el.removeEventListener("pointercancel", onUp);
      el.removeEventListener("wheel", onWheel);
      el.removeEventListener("contextmenu", onCtx);
      window.removeEventListener("keydown", onKey);
    };
  }, [camera, gl]);

  /* ---------- start přeletu ---------- */
  function begin(view: View, selected: BodyId | null, first: boolean) {
    const r = rig.current, c = tmp.current;
    const aspect = size.width / size.height;
    const fit = Math.max(1, 1.5 / aspect);
    if (view === "flyby" || (view === "plane" && sim.earthAlt > 60)) placePlaneInDaylight();
    if (view === "iss" && r.flight !== -1) placeStationInDaylight();
    if (isCraft(view)) stepSimulation(0, 0, false, useSimulationStore.getState().scale === "true", "earth"); // přepočítat polohu po přesunu
    const f = getFocus(view, selected);
    const sunYaw = Math.atan2(-f.pos.x, -f.pos.z);
    const aim = (yaw: number, pitch: number, dist: number) => { r.gYaw = yaw; r.gPitch = pitch; r.gDist = dist; };
    // letadlo a stanici sledujeme z osvětlené strany
    const side = f.frame && c.v.copy(sim.bodies.earth.pos).negate().applyQuaternion(c.q3.copy(f.frame).invert()).x < 0 ? -1 : 1;
    if (view === "oblique") aim(0.6, (35 * Math.PI) / 180, Math.min(46000, 21500 * fit));
    else if (view === "top") aim(0, Math.PI / 2, Math.min(46000, 36000 * Math.max(1, 1 / aspect)));
    else if (view === "plane") aim(0.72 * side, 0.16, 135);
    else if (view === "iss") aim(0.7 * side, 0.34, 190);
    else if (view === "flyby") aim(1.0 * side, 0.1, 330);
    else if (selected === "sun") aim(0.6, 0.12, 3.6 * fit);
    else if (selected) {
      // přilétáme k denní straně, s kouskem noci na okraji
      const dist = selected === "saturn" ? 6.4 : selected === "uranus" ? 5.2 : isMoon(selected) ? 4 : 3.5;
      aim(sunYaw + (isMoon(selected) ? 0.6 : 0.9), selected === "saturn" ? 0.34 : 0.16, dist * fit);
    }
    r.gPan.set(0, 0, 0);
    r.gLookX = r.gLookY = r.lookX = r.lookY = 0;

    if (first) {
      // úvodní nájezd z dálky
      direction(0.15, 1.1, camera.position).multiplyScalar(46000);
      camera.quaternion.setFromEuler(c.e.set(-1.1, 0.15, 0, "YXZ"));
    }
    c.v.copy(camera.position).sub(f.pos);
    r.len0 = c.v.length() / f.unit;
    r.d0.copy(c.v).normalize();
    r.q0.copy(camera.quaternion);
    r.yaw = r.gYaw; r.pitch = r.gPitch; r.dist = r.gDist;
    r.pan.set(0, 0, 0);
    r.t = 0;
    direction(r.yaw, r.pitch, c.dir);
    if (f.frame) c.dir.applyQuaternion(f.frame);
    // čím delší cesta (v řádech), tím delší let
    r.dur = view === "flyby" ? 17 : first ? 4.5 : clamp(1.6 + 0.35 * Math.abs(Math.log(r.len0 / r.gDist)) + 0.4 * r.d0.angleTo(c.dir), 2, 5);
    // dlouhý let o mnoho řádů = výraznější „nádech“ objektivu
    r.fovAmp = view === "flyby" ? 6 : clamp(0.9 * Math.abs(Math.log(r.len0 / r.gDist)), 0, 10);
    r.lnPrev = NaN;
  }

  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 0.05);
    const s = useSimulationStore.getState();
    const r = rig.current, c = tmp.current;
    if (s.flight !== r.flight) { begin(s.view, s.selected, r.flight === -1); r.flight = s.flight; }
    // rozložené letadlo: kamera poodjede výš a šikmo zepředu, aby byly vidět všechny díly
    if (s.explode !== r.explode) {
      r.explode = s.explode;
      if (s.explode && s.view === "plane") { r.gYaw = Math.sign(r.gYaw || 1) * 0.95; r.gPitch = 0.5; r.gDist = Math.max(r.gDist, 150); r.gLookX = r.gLookY = 0; }
    }
    // čas po přepnutí jen postupně zpomaluje a Země se mezitím ještě otočí; letadlo i ISS proto
    // v první části přeletu znovu stavíme na denní stranu, aby po příletu nebyla noc
    if (r.t < 0.6 && (s.view === "plane" || s.view === "flyby")) placePlaneInDaylight();
    else if (r.t < 0.6 && s.view === "iss") placeStationInDaylight();
    const f = getFocus(s.view, s.selected);
    const cam = camera as PerspectiveCamera;
    const earth = sim.bodies.earth;

    const k = 1 - Math.exp(-dt * 7);
    r.yaw += (r.gYaw - r.yaw) * k;
    r.pitch += (r.gPitch - r.pitch) * k;
    const a = Math.max(1e-9, r.dist - f.surface), ga = Math.max(1e-9, r.gDist - f.surface);
    r.dist = f.surface + a * Math.pow(ga / a, k);
    r.pan.lerp(r.gPan, k);
    r.lookX += (r.gLookX - r.lookX) * k;
    r.lookY += (r.gLookY - r.lookY) * k;

    const frame = f.frame ?? IDENT;
    direction(r.yaw, r.pitch, c.dir).applyQuaternion(frame);
    c.q.copy(frame).multiply(c.q2.setFromEuler(c.e.set(-r.pitch, r.yaw, 0, "YXZ")));
    if (f.tiltable) {
      const alt = (r.dist - 1) * EARTH_KM;
      const toHorizon = Math.asin(Math.min(1, 1 / r.dist));
      c.q.multiply(c.q2.setFromAxisAngle(X, (1 - smooth(500, 4200, alt)) * (toHorizon - 0.03)));
    }
    if (r.lookX || r.lookY) c.q.multiply(c.q2.setFromEuler(c.e.set(r.lookY, r.lookX, 0, "YXZ")));

    let len = r.dist;
    const flying = r.t < 1;
    if (flying) {
      r.t = Math.min(1, r.t + dt / r.dur);
      const fly = s.view === "flyby";
      const e = fly ? smooth(0, 1, r.t) : ease(r.t);
      len = r.len0 * Math.pow(r.dist / r.len0, e); // logaritmicky: každý řád vzdálenosti trvá stejně
      c.q2.setFromUnitVectors(r.d0, c.dir);
      c.v.copy(r.d0).applyQuaternion(c.q3.identity().slerp(c.q2, fly ? ease(Math.min(1, r.t * 1.35)) : e));
      c.q3.setFromUnitVectors(c.dir, c.v).multiply(c.q); // orientace, která z této polohy míří na cíl
      c.q.copy(r.q0).slerp(c.q3, smooth(0, 0.55, r.t));
      c.dir.copy(c.v);
    }
    cam.position.copy(f.pos).add(r.pan).addScaledVector(c.dir, len * f.unit);

    // kamera nikdy neprolétne tělesem, které stojí v cestě
    const avoid = (id: BodyId, margin: number) => {
      const b = sim.bodies[id];
      c.v.copy(cam.position).sub(b.pos);
      const d = c.v.length(), min = b.radius * margin;
      if (d < min && d > 0) cam.position.copy(b.pos).addScaledVector(c.v, min / d);
    };
    if (flying && s.selected !== "sun") avoid("sun", 1.5);
    if (f.frame) avoid("earth", flying ? 1 + clamp((0.4 * len * f.unit) / earth.radius, 1.5 / EARTH_KM, 0.35) : 1 + 1.5 / EARTH_KM);
    cam.quaternion.copy(c.q);

    // rychlost přibližování (v řádech vzdálenosti) a otáčení kamery pro efekty
    // výška nad povrchem, ne vzdálenost od středu: sestup ke Zemi je pak „rychlý“ i těsně nad ní
    const ln = Math.log(Math.max(1e-12, cam.position.distanceTo(f.pos) - f.surface * f.unit));
    const kf = 1 - Math.exp(-dt * 10);
    if (Number.isFinite(r.lnPrev) && dt > 0) {
      r.zoomRate += (clamp((ln - r.lnPrev) / dt, -30, 30) - r.zoomRate) * kf;
      r.turnRate += (clamp(2 * Math.acos(Math.min(1, Math.abs(r.qPrev.dot(c.q)))) / dt, 0, 20) - r.turnRate) * kf;
    }
    r.lnPrev = ln;
    r.qPrev.copy(c.q);
    // při průletu se objektiv „nadechne“, rychlé kolečko přidá malý ráz
    r.fovKick += (Math.min(7, Math.max(0, Math.abs(r.zoomRate) - 0.6) * 2.2) - r.fovKick) * (1 - Math.exp(-dt * 5));
    const fov = 45 + (flying ? r.fovAmp * Math.sin(Math.PI * smooth(0, 1, r.t)) : 0) + (flying ? 0 : r.fovKick);
    const fovChanged = Math.abs(cam.fov - fov) > 1e-3;
    if (fovChanged) cam.fov = fov;
    Object.assign(sim.camFx, { zoom: r.zoomRate, turn: r.turnRate, t: r.t, dur: r.dur, flight: r.flight });

    // otevřený panel posune střed záběru, aby pod ním planeta nebyla schovaná
    const wide = size.width >= 900;
    const want = s.drawer === "open" ? (wide ? 220 : size.height * 0.24) : s.caption && wide ? size.width * 0.14 : s.explode && s.view === "plane" && wide ? size.width * 0.07 : 0;
    r.shift += (want - r.shift) * (1 - Math.exp(-dt * 4));
    if (r.shift > 0.5) cam.setViewOffset(size.width, size.height, wide ? r.shift : 0, wide ? 0 : r.shift, size.width, size.height);
    else if (cam.view?.enabled) cam.clearViewOffset();
    else if (fovChanged) cam.updateProjectionMatrix();
    sim.camFx.cx = wide ? -r.shift : 0;
    sim.camFx.cy = wide ? 0 : -r.shift;
    cam.updateMatrixWorld();

    sim.earthAlt = (cam.position.distanceTo(earth.pos) / earth.radius - 1) * EARTH_KM;
  }, -2);

  return null;
}

/** Nejbližší těleso a vzdálenost od jeho povrchu, převedená ze zkráceného měřítka na skutečné kilometry. */
export function measureAltitude(cam: Vector3, selected: BodyId | null, view: View): { body: BodyId; km: number } {
  let body: BodyId = isCraft(view) ? "earth" : (selected ?? "sun");
  if (!selected && !isCraft(view)) {
    let best = Infinity;
    for (const id of PLANETS) {
      const d = cam.distanceTo(sim.bodies[id].pos) - sim.bodies[id].radius;
      if (d < best) { best = d; body = id; }
    }
  }
  const b = sim.bodies[body];
  const rel = cam.distanceTo(b.pos) / b.radius - 1;
  const d = rel * b.radius;
  // blízko platí měřítko poloměru tělesa, daleko měřítko vzdáleností od Slunce; mezi nimi plynulý přechod
  const p = isMoon(body) ? MOON_CFG[body].parent : body === "sun" ? "earth" : body;
  const near = Math.log(b.radiusKm / b.radius), far = Math.log(PLANET_CFG[p].aKm / sim.orbitScale[p]);
  const k = clamp(Math.log(Math.max(1, rel / 12)) / Math.log(Math.max(2, sim.orbitScale[p] / b.radius / 12)), 0, 1);
  return { body, km: d * Math.exp(near + (far - near) * k) };
}
