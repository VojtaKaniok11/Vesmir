import { Matrix3, Matrix4, Quaternion, Vector3 } from "three";
import { MOONS, MOON_CFG, PLANETS, PLANET_CFG, SUN_CFG, isMoon, type BodyId, type MoonId } from "@/data/bodies";
import { axisQuaternion, daysSinceJ2000, moonDirection, planetPosition, spinAngle, spinRate, type PlanetId } from "./astro";

/**
 * Měnitelný stav simulace. Aktualizuje se jednou za snímek mimo React,
 * komponenty z něj ve useFrame pouze čtou.
 */
export interface SimBody {
  id: BodyId;
  parent: PlanetId | null;
  pos: Vector3;
  radius: number;
  radiusKm: number;
  /** sklon osy bez vlastní rotace */
  axis: Quaternion;
  quat: Quaternion;
  rot: Matrix3;
  pole: Vector3;
  spinLag: number;
  /** 1 = plná velikost, méně = zmenšeno v pozadí detailu jiného tělesa */
  presence: number;
}

const make = (id: BodyId, parent: PlanetId | null, radiusKm: number, axis: Quaternion): SimBody => ({
  id, parent, radiusKm, axis,
  pos: new Vector3(), radius: 1, quat: axis.clone(), rot: new Matrix3(),
  pole: new Vector3(0, 1, 0).applyQuaternion(axis), spinLag: 0, presence: 1,
});

const bodies = { sun: make("sun", null, SUN_CFG.radiusKm, axisQuaternion("sun")) } as Record<BodyId, SimBody>;
for (const p of PLANETS) bodies[p] = make(p, null, PLANET_CFG[p].radiusKm, axisQuaternion(p));
for (const m of MOONS) bodies[m] = make(m, MOON_CFG[m].parent, MOON_CFG[m].radiusKm, new Quaternion());

export const EARTH_KM = 6371;
export const PLANE_ALT_KM = 10.5;
export const ISS_ALT_KM = 408;

/** Pohybující se cíl (letadlo, ISS) s vlastním rámem: +Y od Země, −Z ve směru letu. */
export interface Craft { pos: Vector3; frame: Quaternion }

export const sim = {
  time: Date.now(),
  started: Date.now(),
  /** reálné sekundy od startu – animace shaderů */
  clock: 0,
  scaleT: 0,
  bodies,
  orbitScale: {} as Record<PlanetId, number>,
  moonShadowOnEarth: 0,
  earthShadowOnMoon: 0,
  plane: { pos: new Vector3(), frame: new Quaternion(), local: new Vector3(1, 0, 0), dir: new Vector3(0, 1, 0), localFrame: new Quaternion() },
  iss: { pos: new Vector3(), frame: new Quaternion(), local: new Vector3(1, 0, 0), angle: 1 },
  /** výška kamery nad Zemí v km a poloha kamery v poloměrech Země */
  earthAlt: 1e9,
  labels: new Map<string, HTMLElement>(),
  hovered: null as string | null,
  fps: 60,
  /** viditelnost vrstev atmosféry nad obzorem (0–1), čte ji karta s vysvětlením vrstvy */
  layersOpacity: 0,
  /** rozložený pohled na letadlo: 0 složené, 1 rozložené; body pro štítky dílů ve světových souřadnicích */
  planeExplode: 0,
  planeParts: [] as { local: Vector3; pos: Vector3; e: number }[],
  /** vzdálenost kamery od letadla v km */
  planeDistKm: 1e9,
  /** pohyb kamery pro filmové efekty: zoom = změna ln(vzdálenosti) za s, turn = otáčení v rad/s */
  camFx: { zoom: 0, turn: 0, t: 1, dur: 1, flight: -1, cx: 0, cy: 0, sx: 0, sy: 0, sr: 0, sOn: false },
};

const v = new Vector3(), x = new Vector3(), y = new Vector3(), z = new Vector3();
const q = new Quaternion(), yAxis = new Vector3(0, 1, 0);

function basis(X: Vector3, Y: Vector3, Z: Vector3, out: Quaternion) {
  // rychlá konverze ortonormální báze na kvaternion
  const m00 = X.x, m10 = X.y, m20 = X.z, m01 = Y.x, m11 = Y.y, m21 = Y.z, m02 = Z.x, m12 = Z.y, m22 = Z.z;
  const t = m00 + m11 + m22;
  if (t > 0) { const s = 0.5 / Math.sqrt(t + 1); out.set((m21 - m12) * s, (m02 - m20) * s, (m10 - m01) * s, 0.25 / s); }
  else if (m00 > m11 && m00 > m22) { const s = 2 * Math.sqrt(1 + m00 - m11 - m22); out.set(0.25 * s, (m01 + m10) / s, (m02 + m20) / s, (m21 - m12) / s); }
  else if (m11 > m22) { const s = 2 * Math.sqrt(1 + m11 - m00 - m22); out.set((m01 + m10) / s, 0.25 * s, (m12 + m21) / s, (m02 - m20) / s); }
  else { const s = 2 * Math.sqrt(1 + m22 - m00 - m11); out.set((m02 + m20) / s, (m12 + m21) / s, 0.25 * s, (m10 - m01) / s); }
  return out;
}

function craftFrame(up: Vector3, forward: Vector3, out: Quaternion) {
  z.copy(forward).negate();
  x.crossVectors(up, z).normalize();
  z.crossVectors(x, up);
  return basis(x, up, z, out);
}

const TAU = Math.PI * 2;
/** Při velmi rychlém čase omezíme viditelnou rotaci, jinak by planety stroboskopicky blikaly. */
function shownSpin(b: SimBody, id: PlanetId | "sun", d: number, stepMs: number) {
  const real = spinAngle(id, d);
  const step = spinRate(id) * stepMs;
  const limit = 0.09;
  if (Math.abs(step) > limit) b.spinLag += step - Math.sign(step) * limit;
  else if (b.spinLag) {
    b.spinLag = ((b.spinLag + Math.PI) % TAU + TAU) % TAU - Math.PI;
    b.spinLag *= 0.96;
    if (Math.abs(b.spinLag) < 1e-4) b.spinLag = 0;
  }
  return real - b.spinLag;
}

export function stepSimulation(dt: number, speed: number, playing: boolean, trueScale: boolean, focus: PlanetId | null) {
  const stepMs = playing ? dt * 1000 * speed : 0;
  sim.time += stepMs;
  sim.clock += dt;
  const target = trueScale ? 1 : 0;
  sim.scaleT += (target - sim.scaleT) * (1 - Math.exp(-dt * 3));
  if (Math.abs(target - sim.scaleT) < 1e-4) sim.scaleT = target;
  const t = sim.scaleT;
  const mix = (a: number, b: number) => a * Math.pow(b / a, t);
  const d = daysSinceJ2000(sim.time);

  const fade = (b: SimBody, small: number) => { b.presence += ((focus && focus !== b.id ? small : 1) - b.presence) * (1 - Math.exp(-dt * 2.2)); };
  const sun = bodies.sun;
  fade(sun, 0.16);
  sun.radius = mix(SUN_CFG.radius, SUN_CFG.radiusTrue) * sun.presence;
  sun.quat.copy(sun.axis).multiply(q.setFromAxisAngle(yAxis, shownSpin(sun, "sun", d, stepMs)));

  for (const id of PLANETS) {
    const b = bodies[id], c = PLANET_CFG[id];
    fade(b, 0.14);
    b.radius = mix(c.radius, c.radiusTrue) * b.presence;
    const s = (sim.orbitScale[id] = mix(c.orbit, c.orbitTrue));
    planetPosition(id, d, b.pos).multiplyScalar(s);
    b.quat.copy(b.axis).multiply(q.setFromAxisAngle(yAxis, shownSpin(b, id, d, stepMs)));
    b.rot.setFromMatrix4(m4.makeRotationFromQuaternion(b.quat));
  }
  for (const id of MOONS) stepMoon(id, d);

  // letadlo a ISS běží vždy v reálném čase, nezávisle na rychlosti simulace
  const earth = bodies.earth;
  const move = playing ? dt : 0;
  const pl = sim.plane;
  q.setFromAxisAngle(v.crossVectors(pl.local, pl.dir).normalize(), (move * 0.25) / (EARTH_KM + PLANE_ALT_KM));
  pl.local.applyQuaternion(q).normalize();
  pl.dir.applyQuaternion(q).normalize();
  craftFrame(pl.local, pl.dir, pl.localFrame);
  pl.frame.copy(earth.quat).multiply(pl.localFrame);
  pl.pos.copy(pl.local).applyQuaternion(earth.quat).multiplyScalar(earth.radius * (1 + PLANE_ALT_KM / EARTH_KM)).add(earth.pos);

  const iss = sim.iss;
  iss.angle += (move * TAU) / 5570;
  q.copy(earth.axis).multiply(issTilt);
  iss.local.set(Math.cos(iss.angle), 0, -Math.sin(iss.angle)).applyQuaternion(q);
  v.set(-Math.sin(iss.angle), 0, -Math.cos(iss.angle)).applyQuaternion(q);
  craftFrame(iss.local, v, iss.frame);
  iss.pos.copy(iss.local).multiplyScalar(earth.radius * (1 + ISS_ALT_KM / EARTH_KM)).add(earth.pos);
}

const m4 = new Matrix4();
const issTilt = new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), (51.6 * Math.PI) / 180);

function stepMoon(id: MoonId, d: number) {
  const c = MOON_CFG[id], b = bodies[id], p = bodies[c.parent];
  b.radius = p.radius * c.size;
  if (id === "moon") {
    const lat = moonDirection(d, v);
    // Dráha je zkrácená ze 60 na 4,2 poloměru Země, takže by zatmění nastávala každý měsíc.
    // Stíny proto zapínáme jen tehdy, když by stín Země/Měsíce cíl zasáhl i ve skutečnosti.
    const off = Math.abs(Math.sin(lat)) * 60.3;
    sim.moonShadowOnEarth = off < 1.25 ? 1 : 0;
    sim.earthShadowOnMoon = off < 0.95 ? 1 : 0;
    y.set(0, 1, 0);
  } else {
    const a = c.phase + ((d / c.period) % 1) * TAU;
    v.set(Math.cos(a), 0, -Math.sin(a));
    y.set(0, 1, 0);
    if (c.tilt) { q.setFromAxisAngle(x.set(1, 0, 0), c.tilt); v.applyQuaternion(q); y.applyQuaternion(q); }
    v.applyQuaternion(p.axis);
    y.applyQuaternion(p.axis);
  }
  b.pos.copy(v).multiplyScalar(p.radius * c.dist).add(p.pos);
  // vázaná rotace: nultý poledník (+X) míří k planetě
  x.copy(v).negate();
  z.crossVectors(x, y).normalize();
  y.crossVectors(z, x);
  basis(x, y, z, b.quat);
  b.pole.copy(y);
  b.rot.setFromMatrix4(m4.makeRotationFromQuaternion(b.quat));
}

const CITIES: [string, number, number, number][] = [
  ["Evropou", 49, 12, 110], ["Středomořím", 39, 12, 70], ["východním pobřežím USA", 38, -76, 30], ["Kalifornií", 36, -120, 340],
  ["Japonskem", 35, 138, 50], ["Indií", 20, 77, 20], ["Austrálií", -31, 149, 20], ["jihem Afriky", -32, 20, 70],
  ["Brazílií", -21, -44, 40], ["Havají", 21, -157, 60], ["Arábií", 25, 50, 330],
];
/** Postaví letadlo nad místo, kde je právě den. Vrací název oblasti. */
export function placePlaneInDaylight() {
  const e = bodies.earth;
  const sun = e.pos.clone().negate().normalize().applyQuaternion(e.quat.clone().invert());
  let best = CITIES[0], score = -9;
  for (const c of CITIES) {
    const la = (c[1] * Math.PI) / 180, lo = (c[2] * Math.PI) / 180;
    const s = sun.dot(v.set(Math.cos(la) * Math.cos(lo), Math.sin(la), -Math.cos(la) * Math.sin(lo)));
    const f = -Math.abs(s - 0.66); // Slunce zhruba 40° nad obzorem dává nejhezčí reliéf mraků
    if (f > score) { score = f; best = c; }
  }
  const la = (best[1] * Math.PI) / 180, lo = (best[2] * Math.PI) / 180, h = (best[3] * Math.PI) / 180;
  const up = sim.plane.local.set(Math.cos(la) * Math.cos(lo), Math.sin(la), -Math.cos(la) * Math.sin(lo));
  const east = new Vector3(-Math.sin(lo), 0, -Math.cos(lo));
  const north = new Vector3().crossVectors(up, east);
  sim.plane.dir.copy(north).multiplyScalar(Math.cos(h)).addScaledVector(east, Math.sin(h)).normalize();
  return best[0];
}
placePlaneInDaylight();

/** Přesune ISS na osvětlenou část její dráhy, krátce po východu Slunce. */
export function placeStationInDaylight() {
  const e = bodies.earth;
  const s = e.pos.clone().negate().normalize().applyQuaternion(e.axis.clone().multiply(issTilt).invert());
  sim.iss.angle = Math.atan2(-s.z, s.x) - 0.85;
}

export const parentOf = (id: BodyId) => (isMoon(id) ? MOON_CFG[id].parent : null);
