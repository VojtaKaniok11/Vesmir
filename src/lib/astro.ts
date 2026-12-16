import { Matrix4, Quaternion, Vector3 } from "three";

/**
 * Výpočty skutečných poloh těles.
 * Dráhy: Keplerovy elementy JPL (Standish, platné 1800–2050). Rotace: póly a hlavní poledníky IAU.
 * Souřadnice scény: rovina XZ = ekliptika, +Y = severní pól ekliptiky.
 */

export type PlanetId = "mercury" | "venus" | "earth" | "mars" | "jupiter" | "saturn" | "uranus" | "neptune";

const J2000 = Date.UTC(2000, 0, 1, 12);
export const DAY = 86_400_000;
const RAD = Math.PI / 180;
export const daysSinceJ2000 = (ms: number) => (ms - J2000) / DAY;

// [a, e, i, L, ϖ, Ω] a jejich změny za století
const ELEMENTS: Record<PlanetId, [number[], number[]]> = {
  mercury: [[0.38709927, 0.20563593, 7.00497902, 252.2503235, 77.45779628, 48.33076593], [3.7e-7, 1.906e-5, -0.00594749, 149472.67411175, 0.16047689, -0.12534081]],
  venus: [[0.72333566, 0.00677672, 3.39467605, 181.9790995, 131.60246718, 76.67984255], [3.9e-6, -4.107e-5, -0.0007889, 58517.81538729, 0.00268329, -0.27769418]],
  earth: [[1.00000261, 0.01671123, -1.531e-5, 100.46457166, 102.93768193, 0], [5.62e-6, -4.392e-5, -0.01294668, 35999.37244981, 0.32327364, 0]],
  mars: [[1.52371034, 0.0933941, 1.84969142, -4.55343205, -23.94362959, 49.55953891], [1.847e-5, 7.882e-5, -0.00813131, 19140.30268499, 0.44441088, -0.29257343]],
  jupiter: [[5.202887, 0.04838624, 1.30439695, 34.39644051, 14.72847983, 100.47390909], [-1.1607e-4, -1.3253e-4, -0.00183714, 3034.74612775, 0.21252668, 0.20469106]],
  saturn: [[9.53667594, 0.05386179, 2.48599187, 49.95424423, 92.59887831, 113.66242448], [-1.2506e-3, -5.0991e-4, 0.00193609, 1222.49362201, -0.41897216, -0.28867794]],
  uranus: [[19.18916464, 0.04725744, 0.77263783, 313.23810451, 170.9542763, 74.01692503], [-1.96176e-3, -4.397e-5, -0.00242939, 428.48202785, 0.40805281, 0.04240589]],
  neptune: [[30.06992276, 0.00859048, 1.77004347, -55.12002969, 44.96476227, 131.78422574], [2.6291e-4, 5.105e-5, 3.5372e-4, 218.45945325, -0.32241464, -0.00508664]],
};

function orbitPoint(a: number, e: number, i: number, w: number, O: number, E: number, out: Vector3) {
  const xp = a * (Math.cos(E) - e);
  const yp = a * Math.sqrt(1 - e * e) * Math.sin(E);
  const cw = Math.cos(w), sw = Math.sin(w), cO = Math.cos(O), sO = Math.sin(O), ci = Math.cos(i), si = Math.sin(i);
  const x = (cw * cO - sw * sO * ci) * xp + (-sw * cO - cw * sO * ci) * yp;
  const y = (cw * sO + sw * cO * ci) * xp + (-sw * sO + cw * cO * ci) * yp;
  const z = sw * si * xp + cw * si * yp;
  return out.set(x, z, -y);
}

function elementsAt(id: PlanetId, d: number) {
  const [k, r] = ELEMENTS[id];
  // Elementy mají platnost omezenou na staletí; mimo ni necháváme měnit jen střední délku.
  const T = d / 36525;
  const Tc = Math.max(-2.5, Math.min(2.5, T));
  return {
    a: k[0] + r[0] * Tc,
    e: k[1] + r[1] * Tc,
    i: (k[2] + r[2] * Tc) * RAD,
    L: (k[3] + r[3] * T) * RAD,
    peri: (k[4] + r[4] * Tc) * RAD,
    O: (k[5] + r[5] * Tc) * RAD,
  };
}

/** Poslední spočtená excentrická anomálie (0–1 oběhu) – pro stopu na dráze. */
export const orbitPhase = {} as Record<PlanetId, number>;

/** Heliocentrická poloha v násobcích velké poloosy (vzdálenost 1 = střední vzdálenost planety). */
export function planetPosition(id: PlanetId, d: number, out: Vector3) {
  const el = elementsAt(id, d);
  let M = (el.L - el.peri) % (2 * Math.PI);
  if (M > Math.PI) M -= 2 * Math.PI;
  if (M < -Math.PI) M += 2 * Math.PI;
  let E = M + el.e * Math.sin(M);
  for (let k = 0; k < 6; k++) E -= (E - el.e * Math.sin(E) - M) / (1 - el.e * Math.cos(E));
  orbitPhase[id] = E / (2 * Math.PI);
  return orbitPoint(1, el.e, el.i, el.peri - el.O, el.O, E, out);
}

export function orbitPath(id: PlanetId, d: number, n: number) {
  const el = elementsAt(id, d);
  const pts = new Float32Array(n * 3);
  const v = new Vector3();
  for (let k = 0; k < n; k++) {
    orbitPoint(1, el.e, el.i, el.peri - el.O, el.O, (k / n) * 2 * Math.PI, v).toArray(pts, k * 3);
  }
  return pts;
}

// ---------- Orientace os ----------
const OBL = 23.4392911 * RAD;
/** Rektascenze/deklinace (stupně) → směr ve scéně. */
export function equatorialToScene(raDeg: number, decDeg: number, out = new Vector3()) {
  const ra = raDeg * RAD, dec = decDeg * RAD;
  const x = Math.cos(dec) * Math.cos(ra), y = Math.cos(dec) * Math.sin(ra), z = Math.sin(dec);
  const ye = y * Math.cos(OBL) + z * Math.sin(OBL);
  const ze = -y * Math.sin(OBL) + z * Math.cos(OBL);
  return out.set(x, ze, -ye);
}

// [RA pólu, Dec pólu, W0, stupňů za den]
const ROTATION: Record<PlanetId | "sun", [number, number, number, number]> = {
  sun: [286.13, 63.87, 84.176, 14.1844],
  mercury: [281.01, 61.414, 329.5988, 6.1385108],
  venus: [272.76, 67.16, 160.2, -1.4813688],
  earth: [0, 90, 190.147, 360.9856235],
  mars: [317.681, 52.887, 176.63, 350.89198226],
  jupiter: [268.057, 64.495, 284.95, 870.536],
  saturn: [40.589, 83.537, 38.9, 810.7939024],
  uranus: [257.311, -15.175, 203.81, -501.1600928],
  neptune: [299.36, 43.46, 249.978, 541.1397757],
};

export function axisQuaternion(id: PlanetId | "sun") {
  const [ra, dec] = ROTATION[id];
  const Y = equatorialToScene(ra, dec);
  const X = equatorialToScene(ra + 90, 0);
  const Z = new Vector3().crossVectors(X, Y);
  return new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(X, Y, Z));
}
export const spinAngle = (id: PlanetId | "sun", d: number) => {
  const [, , w0, rate] = ROTATION[id];
  return ((w0 + ((rate * d) % 360)) % 360) * RAD;
};
export const spinRate = (id: PlanetId | "sun") => (ROTATION[id][3] * RAD) / DAY; // rad/ms

/** Galaktická soustava pro natočení Mléčné dráhy. */
export function galacticQuaternion() {
  const Y = equatorialToScene(192.859, 27.128);
  const X = equatorialToScene(266.405, -28.936);
  X.addScaledVector(Y, -X.dot(Y)).normalize();
  return new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(X, Y, new Vector3().crossVectors(X, Y)));
}

/** Směr Země → Měsíc (hlavní členy teorie) a ekliptikální šířka. */
export function moonDirection(d: number, out: Vector3) {
  const L = 218.316 + 13.176396 * d;
  const M = (134.963 + 13.064993 * d) * RAD;
  const F = (93.272 + 13.22935 * d) * RAD;
  const D = (297.85 + 12.190749 * d) * RAD;
  const Ms = (357.529 + 0.98560028 * d) * RAD;
  const lon = (L + 6.289 * Math.sin(M) + 1.274 * Math.sin(2 * D - M) + 0.658 * Math.sin(2 * D) - 0.186 * Math.sin(Ms)) * RAD;
  const lat = (5.128 * Math.sin(F) + 0.281 * Math.sin(M + F) + 0.173 * Math.sin(2 * D - F)) * RAD;
  out.set(Math.cos(lat) * Math.cos(lon), Math.sin(lat), -Math.cos(lat) * Math.sin(lon));
  return lat;
}
