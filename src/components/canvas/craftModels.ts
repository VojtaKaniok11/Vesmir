import {
  BoxGeometry, BufferAttribute, BufferGeometry, CanvasTexture, ConeGeometry, CylinderGeometry, DoubleSide, ExtrudeGeometry, Group, LatheGeometry,
  Mesh, MeshStandardMaterial, Object3D, SRGBColorSpace, Shape, SphereGeometry, Vector2, Vector3,
} from "three";

/** Modely jsou v metrech, nos míří do −Z, +Y je nahoru. */

const std = (color: string, roughness = 0.42, metalness = 0.1) =>
  // transparent: kreslí se až po atmosféře, aby je její opar nepřekryl
  new MeshStandardMaterial({ color, roughness, metalness, transparent: true, side: DoubleSide });

/** Plochý díl: obrys v rovině (rozpětí, podél trupu) → vodorovná deska. */
function panel(pts: [number, number][], thick: number) {
  const s = new Shape();
  s.moveTo(...pts[0]);
  pts.slice(1).forEach((p) => s.lineTo(...p));
  s.closePath();
  const g = new ExtrudeGeometry(s, { depth: thick, bevelEnabled: true, bevelThickness: thick * 0.5, bevelSize: thick * 0.6, bevelSegments: 3 });
  g.rotateX(Math.PI / 2); // y obrysu → +Z
  return g;
}

/** Části letadla pro rozložený pohled: každá má objekty, směr rozjetí a bod pro štítek (v metrech modelu). */
export interface PlanePartModel {
  id: string;
  items: { obj: Object3D; base: Vector3; off: Vector3 }[];
  anchor: Vector3;
  anchorOff: Vector3;
}

function fuselageTexture() {
  const cv = document.createElement("canvas");
  cv.width = 2048; cv.height = 512;
  const c = cv.getContext("2d")!;
  c.fillStyle = "#eef1f5"; c.fillRect(0, 0, 2048, 512);
  // spodek trupu lehce šedý, oddělený modrou linkou (v = 0,5 je spodek)
  c.fillStyle = "#cfd5dd"; c.fillRect(0, 196, 2048, 120);
  c.fillStyle = "#1d4fa3"; c.fillRect(90, 190, 1900, 6); c.fillRect(90, 316, 1900, 6);
  for (const row of [128, 384]) {
    c.fillStyle = "#27313d";
    for (let x = 330; x < 1700; x += 17) {
      if ((x > 712 && x < 752) || (x > 1262 && x < 1302)) continue;
      c.beginPath(); c.roundRect(x, row - 6, 7, 12, 3); c.fill();
    }
    // dveře a nouzové východy
    c.strokeStyle = "#9aa4b1"; c.lineWidth = 2;
    for (const x of [285, 725, 1275, 1745]) { c.beginPath(); c.roundRect(x, row - 18, 20, 40, 5); c.stroke(); }
  }
  // čelní okna kokpitu: kolem horní strany (v = 0 i 1) na přídi
  c.fillStyle = "#1a2230";
  for (const [y0, y1] of [[0, 70], [442, 512]]) {
    c.beginPath(); c.moveTo(150, y0); c.lineTo(215, y0); c.lineTo(205, y1); c.lineTo(168, y1); c.closePath(); c.fill();
  }
  c.fillStyle = "#eef1f5";
  for (const y of [22, 48, 464, 490]) c.fillRect(140, y - 2, 90, 4); // sloupky mezi okny
  // šedý kryt radaru na špičce
  c.fillStyle = "#c3c9d1"; c.fillRect(0, 0, 38, 512);
  const t = new CanvasTexture(cv);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

const FL = 63, FR = 2.95;
const radiusAt = (t: number) => {
  let r = FR;
  if (t < 0.12) r = FR * Math.pow(Math.sin(((t / 0.12) * Math.PI) / 2), 0.62);
  if (t > 0.66) r = FR * (1 - 0.9 * Math.pow((t - 0.66) / 0.34, 1.65));
  return Math.max(r, 0.02);
};
/** Úsek trupu od t0 do t1 (0 = špička, 1 = záď). */
function fuselageSection(t0: number, t1: number, steps: number) {
  const prof: Vector2[] = [];
  for (let k = 0; k <= steps; k++) {
    const t = t0 + ((t1 - t0) * k) / steps;
    prof.push(new Vector2(radiusAt(t), t * FL));
  }
  const g = new LatheGeometry(prof, 56);
  const uv = g.attributes.uv as BufferAttribute, pos = g.attributes.position as BufferAttribute;
  for (let i = 0; i < uv.count; i++) {
    const t = pos.getY(i) / FL;
    uv.setXY(i, t, (uv.getX(i) + 0.5) % 1.0001);
    if (t > 0.66) pos.setZ(i, pos.getZ(i) - 1.9 * Math.pow((t - 0.66) / 0.34, 1.6));
  }
  g.computeVertexNormals();
  return g;
}

export function buildPlane() {
  const g = new Group();
  const white = std("#eef1f5"), gray = std("#b9c1cb", 0.5), grayDark = std("#98a2ae", 0.5), dark = std("#161b22", 0.3);
  const navy = std("#1d4fa3", 0.45), navyDark = std("#163b7a", 0.45), metal = std("#c9ced6", 0.3, 0.45), fanMat = std("#4a5160", 0.35, 0.6);
  const rubber = std("#1b1d21", 0.85), strut = std("#aeb4bc", 0.35, 0.6);
  const parts = new Map<string, PlanePartModel>();
  const part = (id: string, anchor: [number, number, number], anchorOff: [number, number, number]) =>
    parts.set(id, { id, items: [], anchor: new Vector3(...anchor), anchorOff: new Vector3(...anchorOff) });
  const OFF: Record<string, [number, number, number]> = {
    nose: [0, 1, -17], fuselage: [0, 0, 0], wings: [17, 0, -2], flaps: [24, -2.5, 11], engines: [7, -12, -7],
    hstab: [10, 3, 14], fin: [0, 13, 15], gear: [0, -9, -2],
  };
  part("nose", [0, 1.4, -27.5], OFF.nose);
  part("fuselage", [0, 3, -6], OFF.fuselage);
  part("wings", [-21, -0.3, 4], [-OFF.wings[0], OFF.wings[1], OFF.wings[2]]);
  part("flaps", [-16, -1.4, 8.5], [-OFF.flaps[0], OFF.flaps[1], OFF.flaps[2]]);
  part("engines", [10.2, -4.6, -4.6], OFF.engines);
  part("hstab", [6.5, 2.2, 29], OFF.hstab);
  part("fin", [0, 10.5, 30], OFF.fin);
  part("gear", [5.5, -6.4, 3.5], OFF.gear);
  const gear = new Group();
  const fans: Group[] = [];

  /** přidá díl do skupiny i do seznamu částí; sd zrcadlí směr rozjetí pro levou stranu */
  const add = <T extends Object3D>(id: string, obj: T, x = 0, y = 0, z = 0, sd = 1, parent: Object3D = g): T => {
    obj.position.set(x, y, z);
    obj.traverse((o) => { o.renderOrder = 10; });
    parent.add(obj);
    const o = OFF[id];
    parts.get(id)!.items.push({ obj, base: obj.position.clone(), off: new Vector3(o[0] * sd, o[1], o[2]) });
    return obj;
  };
  const mesh = (geo: BufferGeometry, mat: MeshStandardMaterial) => new Mesh(geo, mat);

  // trup: příď s kokpitem zvlášť, aby se dala odsunout
  const skin = new MeshStandardMaterial({ map: fuselageTexture(), roughness: 0.4, metalness: 0.1, transparent: true });
  for (const [id, t0, t1, n] of [["nose", 0, 0.13, 24], ["fuselage", 0.13, 1, 72]] as const) {
    const m = add(id, mesh(fuselageSection(t0, t1, n), skin), 0, 0, -FL / 2);
    m.rotation.x = Math.PI / 2;
  }
  const fairing = add("fuselage", mesh(new SphereGeometry(1, 32, 16), std("#dfe3e8", 0.45)), 0, -2.15, 1.5);
  fairing.scale.set(2.7, 1.25, 10.5);
  const apu = add("fuselage", mesh(new CylinderGeometry(0.28, 0.22, 0.9, 16), dark), 0, 1.9, 31.7);
  apu.rotation.x = Math.PI / 2;

  for (const sd of [1, -1]) {
    // křídlo, zahnutý konec a odtoková hrana s klapkami a křidélky (stejná poloha jako křídlo)
    const wingAt = <T extends Object3D>(id: string, o: T) => {
      add(id, o, sd * 1.6, -1.2, 0, sd);
      o.scale.x = sd;
      o.rotation.z = sd * 0.085;
      return o;
    };
    wingAt("wings", mesh(panel([[0, -8.5], [10, -0.6], [29.5, 9.6], [30.2, 12.2], [10.5, 5.2], [0, 5.6]], 0.42), gray));
    for (const pts of [[[1.5, 5.0], [10.5, 4.7], [10.5, 7.4], [1.5, 7.5]], [[11, 4.9], [20, 8.1], [20, 10.1], [11, 7.3]]] as [number, number][][])
      wingAt("flaps", mesh(panel(pts, 0.3), grayDark));
    wingAt("flaps", mesh(panel([[21, 8.5], [28, 11.0], [28, 12.6], [21, 10.3]], 0.3), navy));
    const winglet = add("wings", mesh(panel([[0, 0], [2.7, 2.2], [2.7, 3.4], [0, 2.7]], 0.2), navy), sd * 31.5, 1.35, 9.5, sd);
    winglet.scale.x = sd;
    winglet.rotation.z = sd * 1.25;

    // vodorovná ocasní plocha s výškovkou
    for (const [pts, mat] of [[[[0, -3.4], [9.2, 2.6], [9.4, 4.4], [0, 2.4]], gray], [[[0.5, 2.0], [9.0, 3.8], [9.2, 5.2], [0.5, 3.6]], grayDark]] as const) {
      const t = add("hstab", mesh(panel(pts as unknown as [number, number][], 0.24), mat), sd * 0.7, 1.9, 26, sd);
      t.scale.x = sd;
      t.rotation.z = sd * 0.1;
    }

    // motor: gondola, ventilátor s lopatkami, kužel, jádro a pylon
    const ex = sd * 10.2, ey = -2.7, ez = -4.6;
    const eng = new Group();
    const nac = mesh(new LatheGeometry([[1.45, 0], [1.72, 0.35], [1.78, 1.6], [1.55, 3.6], [1.15, 5]].map(([a, b]) => new Vector2(a, b)), 40), white);
    nac.rotation.x = Math.PI / 2;
    const lip = mesh(new LatheGeometry([[1.3, 0.25], [1.45, 0], [1.6, 0.06], [1.72, 0.38]].map(([a, b]) => new Vector2(a, b)), 40), metal);
    lip.rotation.x = Math.PI / 2;
    lip.position.z = -0.03;
    const back = mesh(new CylinderGeometry(1.4, 1.4, 0.1, 32), dark);
    back.rotation.x = Math.PI / 2;
    back.position.z = 1.2;
    const fan = new Group();
    fan.position.z = 0.75;
    for (let i = 0; i < 22; i++) {
      const b = mesh(new BoxGeometry(0.16, 1.22, 0.04), fanMat);
      b.position.set(Math.sin((i / 22) * Math.PI * 2) * 0.82, Math.cos((i / 22) * Math.PI * 2) * 0.82, 0);
      b.rotation.set(0, 0.5, -(i / 22) * Math.PI * 2);
      fan.add(b);
    }
    const spinner = mesh(new ConeGeometry(0.42, 1.0, 24), metal);
    spinner.rotation.x = -Math.PI / 2;
    spinner.position.z = -0.1;
    fan.add(spinner);
    fans.push(fan);
    const core = mesh(new CylinderGeometry(0.85, 0.45, 1.8, 24), metal);
    core.rotation.x = -Math.PI / 2;
    core.position.z = 5.4;
    const pylon = mesh(new BoxGeometry(0.4, 1.3, 4.2), gray);
    pylon.position.set(0, 1.6, 3.6);
    eng.add(nac, lip, back, fan, core, pylon);
    add("engines", eng, ex, ey, ez, sd);

    // hlavní podvozek: vzpěra a čtyři kola
    const mg = new Group();
    const leg = mesh(new CylinderGeometry(0.22, 0.22, 3.2, 12), strut);
    leg.position.y = -1.4;
    mg.add(leg);
    for (const dz of [-0.75, 0.75]) for (const dx of [-0.42, 0.42]) {
      const w = mesh(new CylinderGeometry(0.6, 0.6, 0.42, 20), rubber);
      w.rotation.z = Math.PI / 2;
      w.position.set(dx, -3.05, dz);
      mg.add(w);
    }
    add("gear", mg, sd * 5.2, -2.4, 3.5, sd, gear);
  }
  // příďový podvozek
  const ng = new Group();
  const nleg = mesh(new CylinderGeometry(0.17, 0.17, 2.4, 12), strut);
  nleg.position.y = -1.1;
  ng.add(nleg);
  for (const dx of [-0.3, 0.3]) {
    const w = mesh(new CylinderGeometry(0.42, 0.42, 0.3, 18), rubber);
    w.rotation.z = Math.PI / 2;
    w.position.set(dx, -2.3, 0);
    ng.add(w);
  }
  add("gear", ng, 0, -2.4, -24, 1, gear);
  g.add(gear);

  // svislá ocasní plocha: kýl, směrovka a bílý pruh
  const fin = (pts: [number, number][], depth: number, mat: MeshStandardMaterial, x: number) => {
    const s = new Shape();
    s.moveTo(...pts[0]);
    pts.slice(1).forEach((p) => s.lineTo(...p));
    s.closePath();
    const geo = new ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelThickness: 0.1, bevelSize: 0.12, bevelSegments: 2 });
    geo.rotateY(-Math.PI / 2);
    add("fin", mesh(geo, mat), x, 2, 21);
  };
  fin([[0, 0], [8, 9.4], [10.3, 9.4], [8.8, 0]], 0.32, navy, 0.16);
  fin([[8.75, 0.5], [10.2, 8.9], [11.3, 8.9], [10.0, 0.5]], 0.26, navyDark, 0.13);
  fin([[3.2, 3.4], [9.2, 7.3], [9.5, 8.1], [3.4, 4.3]], 0.42, white, 0.21);

  return { group: g, parts: [...parts.values()], fans, gear };
}

export function buildISS() {
  const g = new Group();
  const white = std("#e8e8e4", 0.5, 0.2), truss = std("#a7abb0", 0.5, 0.5), gold = std("#c98d3d", 0.4, 0.3), rad = std("#f4f5f6", 0.6, 0);
  const cv = document.createElement("canvas");
  cv.width = 64; cv.height = 256;
  const c = cv.getContext("2d")!;
  c.fillStyle = "#8a6a34"; c.fillRect(0, 0, 64, 256);
  c.fillStyle = "#3a3a4e";
  for (let x = 0; x < 8; x++) for (let y = 0; y < 32; y++) c.fillRect(x * 8 + 1, y * 8 + 1, 6, 6);
  const tx = new CanvasTexture(cv);
  tx.colorSpace = SRGBColorSpace;
  const solar = new MeshStandardMaterial({ map: tx, roughness: 0.35, metalness: 0.3, side: DoubleSide, emissive: "#0a0d22", transparent: true });
  const add = (geo: BufferGeometry, mat: MeshStandardMaterial, x: number, y: number, z: number, rx = 0, rz = 0) => {
    const m = new Mesh(geo, mat);
    m.position.set(x, y, z);
    m.rotation.set(rx, 0, rz);
    m.renderOrder = 10;
    g.add(m);
  };
  const cyl = (r: number, l: number) => new CylinderGeometry(r, r, l, 24);
  const H = Math.PI / 2;

  add(new BoxGeometry(94, 2.4, 2.4), truss, 0, 3, 0);
  for (let x = -44; x <= 44; x += 8) add(new BoxGeometry(0.5, 3.6, 3.6), white, x, 3, 0);
  for (const s of [1, -1]) {
    for (const x of [34, 45]) for (const z of [1, -1]) {
      add(new BoxGeometry(4.6, 0.1, 33), solar, s * x - 2.7, 3, z * 19);
      add(new BoxGeometry(4.6, 0.1, 33), solar, s * x + 2.7, 3, z * 19);
      add(new BoxGeometry(0.4, 0.4, 35), gold, s * x, 3.1, z * 18.5);
    }
    add(new BoxGeometry(9, 0.15, 22), rad, s * 13, 2.6, 14);
    add(new BoxGeometry(12, 0.1, 3), solar, s * 8, -1, 33);
  }
  // obytné moduly: Harmony, Destiny, Unity, Zarja, Zvezda, Columbus, Kibó
  add(cyl(2.2, 7), white, 0, -1, -9, H);
  add(cyl(2.2, 8.5), white, 0, -1, -1, H);
  add(cyl(2.1, 6), white, 0, -1, 6.8, H);
  add(cyl(2.05, 12.5), white, 0, -1, 17, H);
  add(cyl(1.5, 13), white, 0, -1, 30, H);
  add(cyl(2.2, 7), white, -6, -1, -10, 0, H);
  add(cyl(2.25, 11), white, 8, -1, -10, 0, H);
  add(cyl(2.2, 6.5), white, 0, -5.5, 6);
  add(cyl(1.4, 4), gold, 0, -4.2, 22);
  return g;
}
