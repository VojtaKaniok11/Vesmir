"use client";
import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import { AdditiveBlending, BufferAttribute, BufferGeometry, Color, DoubleSide, Group, HemisphereLight, Mesh, MeshBasicMaterial, Quaternion, ShaderMaterial, Vector3 } from "three";
import { EARTH_LAYERS } from "@/data/atmosphereLayers";
import { EARTH_KM, sim } from "@/lib/sim";
import { NOISE } from "@/lib/shaders";
import { useSimulationStore } from "@/store/useSimulationStore";
import { buildISS, buildPlane } from "./craftModels";

const METER = 1 / (EARTH_KM * 1000);
const LOGV = "#include <common>\n#include <logdepthbuf_pars_vertex>\n";
const LOGF = "#include <common>\n#include <logdepthbuf_pars_fragment>\n";
const v = new Vector3();
const q = new Quaternion();
const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** Pás mezi dvěma výškami; x = úhel 0–1, y = 0 dole / 1 nahoře. */
function stripGeometry(n: number) {
  const p = new Float32Array((n + 1) * 6), idx: number[] = [];
  for (let k = 0; k <= n; k++) {
    p.set([k / n, 0, 0, k / n, 1, 0], k * 6);
    if (k < n) { const a = k * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(p, 3));
  g.setIndex(idx);
  return g;
}

/** Svislá rovina nad obzorem kamery – sdílí ji pásy vrstev i jejich popisky. */
export const horizon = { up: new Vector3(0, 1, 0), fwd: new Vector3(0, 0, -1), right: new Vector3(1, 0, 0), theta: 0.1, opacity: 0 };

/** Bod ve výšce `altKm` nad obzorem, pod azimutem `az` od směru pohledu (v poloměrech Země). */
export function horizonPoint(altKm: number, az: number, out: Vector3) {
  const r = 1 + altKm / EARTH_KM, s = Math.sin(horizon.theta) * r, c = Math.cos(horizon.theta) * r;
  return out.copy(horizon.up).multiplyScalar(c).addScaledVector(horizon.fwd, s * Math.cos(az)).addScaledVector(horizon.right, s * Math.sin(az));
}

function AltitudeBands() {
  const group = useRef<Group>(null!);
  const geo = useMemo(() => stripGeometry(160), []);
  const mats = useMemo(() => EARTH_LAYERS.map((l) => new ShaderMaterial({
    transparent: true, depthWrite: false, side: DoubleSide, blending: AdditiveBlending,
    uniforms: {
      uUp: { value: new Vector3() }, uF: { value: new Vector3() }, uR: { value: new Vector3() }, uT: { value: 0 },
      uA: { value: 1 + Math.max(0.2, l.from) / EARTH_KM }, uB: { value: 1 + Math.min(l.to, 2500) / EARTH_KM },
      uC: { value: new Color(l.color) }, uO: { value: 0 },
    },
    vertexShader: `${LOGV}
      uniform vec3 uUp, uF, uR; uniform float uT, uA, uB; varying vec2 vQ;
      void main(){
        float az = (position.x - .5) * 3.4, r = mix(uA, uB, position.y); vQ = position.xy;
        vec3 p = uUp*cos(uT)*r + (uF*cos(az) + uR*sin(az))*sin(uT)*r;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.);
        #include <logdepthbuf_vertex>
      }`,
    fragmentShader: `${LOGF}
      uniform vec3 uC; uniform float uO; varying vec2 vQ;
      void main(){
        #include <logdepthbuf_fragment>
        float px = fwidth(vQ.y);
        float line = smoothstep(px*1.8, px*.4, vQ.y);
        float side = smoothstep(0., .14, vQ.x) * smoothstep(1., .86, vQ.x);
        float fill = .022*pow(1. - vQ.y, 2.) + .004;
        gl_FragColor = vec4(uC * (line*.7 + fill) * uO * side, 1.);
      }`,
  })), []);

  useFrame(({ camera }) => {
    const e = sim.bodies.earth, s = useSimulationStore.getState();
    v.copy(camera.position).sub(e.pos).divideScalar(e.radius);
    const r = v.length(), alt = (r - 1) * EARTH_KM;
    const want = s.layers && s.selected === "earth" ? 1 - smooth(1000, 2600, alt) : 0;
    horizon.opacity += (want - horizon.opacity) * 0.1;
    sim.layersOpacity = horizon.opacity;
    group.current.visible = horizon.opacity > 0.01;
    horizon.up.copy(v).divideScalar(r);
    camera.getWorldDirection(horizon.fwd);
    horizon.fwd.addScaledVector(horizon.up, -horizon.fwd.dot(horizon.up));
    if (horizon.fwd.lengthSq() < 1e-6) horizon.fwd.set(0, 1, 0).applyQuaternion(camera.quaternion);
    horizon.fwd.normalize();
    horizon.right.crossVectors(horizon.fwd, horizon.up).normalize();
    // pásy stojí přesně na obzoru, takže jejich zdánlivá výška odpovídá skutečnosti
    horizon.theta = Math.acos(1 / Math.max(1.0002, r));
    if (!group.current.visible) return;
    group.current.position.copy(e.pos);
    group.current.scale.setScalar(e.radius);
    for (const m of mats) {
      m.uniforms.uUp.value.copy(horizon.up);
      m.uniforms.uF.value.copy(horizon.fwd);
      m.uniforms.uR.value.copy(horizon.right);
      m.uniforms.uT.value = horizon.theta;
      m.uniforms.uO.value = horizon.opacity;
    }
  });
  return <group ref={group}>{mats.map((m, i) => <mesh key={i} geometry={geo} material={m} renderOrder={6} frustumCulled={false} />)}</group>;
}

/** Polární záře: závěsy ve výšce 100–290 km kolem geomagnetických pólů, jen na noční straně. */
function Aurora() {
  const group = useRef<Group>(null!);
  const geo = useMemo(() => stripGeometry(360), []);
  const mats = useMemo(() => [1, -1].map((hemi) => new ShaderMaterial({
    transparent: true, depthWrite: false, side: DoubleSide, blending: AdditiveBlending,
    uniforms: { uTime: { value: 0 }, uH: { value: hemi }, uSun: { value: new Vector3() }, uO: { value: 0 } },
    vertexShader: `${LOGV}${NOISE}
      uniform float uH, uTime; varying vec3 vP; varying float vY; varying float vA;
      void main(){
        float a = position.x * 6.28318; vA = a; vY = position.y;
        vec2 c = vec2(cos(a), sin(a));
        float w = (vnoise(vec3(c*4., uTime*.05)) - .5)*.16 + (vnoise(vec3(c*17., uTime*.09)) - .5)*.04;
        float col = .36 + w, r = 1. + mix(100., 290., position.y)/6371.;
        vec3 p = vec3(c.x*sin(col), cos(col)*uH, c.y*sin(col));
        float t = .17;
        p = vec3(p.x*cos(t) + p.y*sin(t), -p.x*sin(t) + p.y*cos(t), p.z) * r;
        vP = p;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.);
        #include <logdepthbuf_vertex>
      }`,
    fragmentShader: `${LOGF}${NOISE}
      uniform float uTime, uO; uniform vec3 uSun; varying vec3 vP; varying float vY; varying float vA;
      void main(){
        #include <logdepthbuf_fragment>
        vec2 c = vec2(cos(vA), sin(vA));
        float ray = vnoise(vec3(c*90., uTime*.4))*.6 + vnoise(vec3(c*260., uTime*.7))*.4;
        float big = smoothstep(.3, .75, vnoise(vec3(c*3., uTime*.06 + 4.)));
        float night = smoothstep(.12, -.2, dot(normalize(vP), uSun));
        float y = smoothstep(0., .06, vY) * pow(max(1. - vY, 0.), 1.7);
        vec3 col = mix(vec3(.12,1.,.45), vec3(.75,.15,.5), smoothstep(.25, .85, vY));
        gl_FragColor = vec4(col * y * (.25 + ray) * big * night * uO, 1.);
      }`,
  })), []);

  useFrame(() => {
    const e = sim.bodies.earth;
    const o = 0.5 * (1 - smooth(9000, 40000, sim.earthAlt));
    group.current.visible = o > 0.01;
    if (!group.current.visible) return;
    group.current.position.copy(e.pos);
    group.current.scale.setScalar(e.radius);
    group.current.quaternion.copy(e.quat);
    q.copy(e.quat).invert();
    for (const m of mats) {
      m.uniforms.uTime.value = sim.clock;
      m.uniforms.uO.value = o;
      m.uniforms.uSun.value.copy(e.pos).negate().normalize().applyQuaternion(q);
    }
  });
  return <group ref={group}>{mats.map((m, i) => <mesh key={i} geometry={geo} material={m} renderOrder={6} frustumCulled={false} />)}</group>;
}

/** Poziční světlo; blink = perioda v sekundách (dvojitý záblesk). */
function Beacon({ at, color, size, blink = 0, phase = 0 }: { at: [number, number, number]; color: string; size: number; blink?: number; phase?: number }) {
  const ref = useRef<Mesh>(null!);
  const mat = useMemo(() => new MeshBasicMaterial({ color: new Color(color).multiplyScalar(5), transparent: true }), [color]);
  useFrame(() => {
    const t = blink ? (sim.clock + phase) % blink : 0;
    ref.current.visible = !blink || t < 0.09 || (t > 0.2 && t < 0.27);
  });
  return <mesh ref={ref} position={at} material={mat} renderOrder={11}><sphereGeometry args={[size, 12, 8]} /></mesh>;
}

const TRAIL = 9000;
function Contrail() {
  const { geo, mat } = useMemo(() => {
    // dva překřížené pásy za každým motorem; y = poměrná vzdálenost za letadlem
    const p: number[] = [], k: number[] = [], idx: number[] = [], n = 90;
    for (const s of [-1, 1]) for (const cross of [0, 1]) {
      const base = p.length / 3;
      for (let i = 0; i <= n; i++) {
        const t = Math.pow(i / n, 2.4);
        p.push(-1, t, s, 1, t, s);
        k.push(cross, cross);
        if (i < n) { const a = base + i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
      }
    }
    const geo = new BufferGeometry();
    geo.setAttribute("position", new BufferAttribute(new Float32Array(p), 3));
    geo.setAttribute("aCross", new BufferAttribute(new Float32Array(k), 1));
    geo.setIndex(idx);
    const mat = new ShaderMaterial({
      transparent: true, depthWrite: false, side: DoubleSide, uniforms: { uTime: { value: 0 } },
      vertexShader: `${LOGV}
        attribute float aCross; varying vec2 vQ; varying float vS;
        void main(){
          float t = position.y, d = 34. + t*${TRAIL}., w = 1.1 + 26.*sqrt(t) + 42.*t;
          vQ = vec2(position.x, d); vS = position.z + aCross*3.;
          vec3 p = vec3(position.z*mix(10.2, 16., smoothstep(0., .5, t)), -2.6 - 30.*t*t, d);
          if(aCross < .5) p.x += position.x*w; else p.y += position.x*w*.75;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.);
          #include <logdepthbuf_vertex>
        }`,
      fragmentShader: `${LOGF}${NOISE}
        uniform float uTime; varying vec2 vQ; varying float vS;
        void main(){
          #include <logdepthbuf_fragment>
          float t = vQ.y/${TRAIL}.;
          float s = vQ.y - uTime*250.; // struktura stojí ve vzduchu, letadlo od ní odlétá
          float n = fbm(vec3(vQ.x*1.6, s*.018, vS*7.), 5);
          float edge = 1. - smoothstep(.1 + .6*n, 1., abs(vQ.x));
          float a = edge * smoothstep(34., 62., vQ.y) * .85 * (1. - smoothstep(0., 1., t)) * (.45 + .9*n);
          gl_FragColor = vec4(vec3(1.35, 1.4, 1.48), a*.62);
        }`,
    });
    return { geo, mat };
  }, []);
  useFrame(() => { mat.uniforms.uTime.value = sim.clock % 4000; });
  return <mesh geometry={geo} material={mat} renderOrder={9} frustumCulled={false} />;
}

/** Pružný dojezd s malým přestřelením, díly „docvaknou“ na místo. */
const easeBack = (t: number) => 1 + 2.2 * Math.pow(t - 1, 3) + 1.2 * Math.pow(t - 1, 2);

function Airliner() {
  const ref = useRef<Group>(null!);
  const lights = useRef<Group>(null!);
  const model = useMemo(buildPlane, []);
  const explode = useRef(0);
  useFrame(({ camera }, dt) => {
    const p = sim.plane, R = sim.bodies.earth.radius;
    ref.current.position.copy(p.pos);
    ref.current.quaternion.copy(p.frame);
    ref.current.scale.setScalar(R * METER);
    ref.current.visible = camera.position.distanceTo(p.pos) / R < 0.35;

    // rozložený pohled: díly se rozjedou postupně, ventilátory motorů se točí
    const s = useSimulationStore.getState();
    const want = s.explode && s.view === "plane" ? 1 : 0;
    explode.current = Math.min(1, Math.max(0, explode.current + Math.sign(want - explode.current) * Math.min(dt, 0.05) / 1.8));
    const E = explode.current;
    sim.planeExplode = E;
    for (const f of model.fans) f.rotation.z += Math.min(dt, 0.05) * 38;
    model.gear.visible = E > 0.01;
    lights.current.visible = E < 0.02;
    model.parts.forEach((part, i) => {
      const lin = Math.min(1, Math.max(0, (E - i * 0.06) / 0.52));
      const e = lin <= 0 ? 0 : easeBack(lin);
      for (const it of part.items) it.obj.position.copy(it.base).addScaledVector(it.off, e);
      if (part.id === "gear") for (const it of part.items) it.obj.scale.setScalar(Math.max(0.001, Math.min(1, lin * 1.4)));
      // jen poloha v modelu (metry); do světa ji převádí až štítkovač, s polohou letadla z tohoto snímku
      const out = sim.planeParts[i] ?? (sim.planeParts[i] = { local: new Vector3(), pos: new Vector3(), e: 0 });
      out.e = lin;
      out.local.copy(part.anchor).addScaledVector(part.anchorOff, e);
    });
  });
  return (
    <group ref={ref}>
      <primitive object={model.group} />
      <group ref={lights}>
      <Beacon at={[-32.6, 1.6, 11]} color="#ff2a1c" size={0.24} />
      <Beacon at={[32.6, 1.6, 11]} color="#1cff5a" size={0.24} />
      <Beacon at={[0, 2.5, 31.5]} color="#ffffff" size={0.2} />
      <Beacon at={[0, 3.1, -6]} color="#ff3020" size={0.28} blink={1.2} />
      <Beacon at={[-32.4, 1.5, 11.8]} color="#ffffff" size={0.32} blink={1.1} phase={0.5} />
      <Beacon at={[32.4, 1.5, 11.8]} color="#ffffff" size={0.32} blink={1.1} phase={0.5} />
      <Contrail />
      </group>
    </group>
  );
}

/** Světlo oblohy a mraků na letadle a ISS; ostatní tělesa mají vlastní shadery, takže je neovlivní. */
function SkyLight() {
  const ref = useRef<HemisphereLight>(null!);
  useFrame(() => {
    const e = sim.bodies.earth, view = useSimulationStore.getState().view;
    const craft = view === "iss" ? sim.iss : sim.plane;
    v.copy(craft.pos).sub(e.pos).normalize();
    ref.current.position.copy(v);
    const day = smooth(-0.1, 0.35, -v.dot(e.pos) / e.pos.length());
    ref.current.intensity = 0.15 + day * (view === "iss" ? 0.9 : 1.9);
  });
  return <hemisphereLight ref={ref} args={["#a9c8ff", "#e6eefb", 1]} />;
}

function Station() {
  const ref = useRef<Group>(null!);
  const model = useMemo(buildISS, []);
  useFrame(({ camera }) => {
    const R = sim.bodies.earth.radius;
    ref.current.position.copy(sim.iss.pos);
    ref.current.quaternion.copy(sim.iss.frame);
    ref.current.scale.setScalar(R * METER);
    ref.current.visible = camera.position.distanceTo(sim.iss.pos) / R < 0.5;
  });
  return <group ref={ref}><primitive object={model} /></group>;
}

export function EarthAtmosphereLayer() {
  return <><AltitudeBands /><Aurora /><SkyLight /><Airliner /><Station /></>;
}
