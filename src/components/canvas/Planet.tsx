"use client";
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import {
  BackSide, BufferAttribute, BufferGeometry, Color, DoubleSide, FrontSide, Group, Matrix3, Matrix4, Mesh, NormalBlending,
  CustomBlending, OneFactor, OneMinusSrcAlphaFactor, Quaternion, RingGeometry, ShaderMaterial, SphereGeometry, Texture, Vector2, Vector3, Vector4,
} from "three";
import { MOONS, MOON_CFG, PLANET_CFG, isMoon, type BodyId, type MoonId } from "@/data/bodies";
import { daysSinceJ2000, orbitPath, orbitPhase, type PlanetId } from "@/lib/astro";
import { atmoFragment, atmoVertex, bodyFragment, bodyVertex, cloudFragment, orbitFragment, orbitVertex, ringFragment, ringVertex } from "@/lib/shaders";
import { sim } from "@/lib/sim";
import { solid, useTextureInto } from "@/lib/textures";
import { useSimulationStore } from "@/store/useSimulationStore";

const black = solid("#000000");
const flat = solid("#8080ff");
const tmp = new Vector3();
const smooth = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

interface Look { style: number; bump: number; soft: number; ambient: number; sat?: number; tint?: string; rim?: [number, number, number] }
const LOOK: Record<PlanetId, Look> = {
  mercury: { style: 0, bump: 2.6, soft: 0, ambient: 0.022, tint: "#f3e6d8" },
  venus: { style: 5, bump: 0, soft: 0.22, ambient: 0.02, sat: 0.9, tint: "#fff2d8" },
  earth: { style: 1, bump: 0, soft: 0.1, ambient: 0.018, sat: 1.02, tint: "#ffffff" },
  mars: { style: 0, bump: 1.5, soft: 0.06, ambient: 0.022, sat: 0.72, tint: "#ffe9da" },
  jupiter: { style: 2, bump: 0, soft: 0.14, ambient: 0.018, sat: 1.12, rim: [0.5, 0.42, 0.36] },
  saturn: { style: 2, bump: 0, soft: 0.16, ambient: 0.02, sat: 1.08, rim: [0.55, 0.48, 0.34] },
  uranus: { style: 4, bump: 0, soft: 0.2, ambient: 0.03, tint: "#dffcff" },
  neptune: { style: 3, bump: 0, soft: 0.2, ambient: 0.035, sat: 1.15, tint: "#9db8ff" },
};
const MOON_LOOK: Partial<Record<MoonId, Partial<Look>>> = {
  moon: { bump: 2.4, tint: "#f4f1ec" }, io: { bump: 0.3, sat: 0.9, tint: "#fff3cf" }, europa: { bump: 1 }, enceladus: { bump: 1.6, tint: "#ffffff" },
  titan: { bump: 0, soft: 0.25 }, triton: { bump: 1.2, tint: "#ffeee8" },
};

interface Atmo { tau: [number, number, number]; h: number; hFar?: number; power: number; mie: number; glow?: [number, number, number] }
const ATMO: Partial<Record<BodyId, Atmo>> = {
  earth: { tau: [0.046, 0.108, 0.265], h: 8 / 6371, hFar: 0.003, power: 1.15, mie: 0.006 },
  venus: { tau: [0.16, 0.12, 0.06], h: 0.004, power: 1.5, mie: 0.05 },
  mars: { tau: [0.05, 0.034, 0.024], h: 0.0045, power: 1.7, mie: 0.02 },
  uranus: { tau: [0.03, 0.08, 0.1], h: 0.006, power: 1.4, mie: 0 },
  neptune: { tau: [0.02, 0.06, 0.16], h: 0.006, power: 1.6, mie: 0 },
  titan: { tau: [0.1, 0.11, 0.2], h: 0.018, power: 1.7, mie: 0.03 },
};

const RINGS: Partial<Record<PlanetId, { range: [number, number]; kind: number }>> = {
  jupiter: { range: [1.4, 1.83], kind: 2 },
  saturn: { range: [1.239, 2.334], kind: 0 },
  uranus: { range: [1.6, 2.06], kind: 1 },
  neptune: { range: [1.6, 2.6], kind: 3 },
};

/** Brambora: koule zdeformovaná šumem a několika velkými krátery. */
function irregularGeometry(scale: [number, number, number], seed: number) {
  const g = new SphereGeometry(1, 96, 64);
  const p = g.attributes.position as BufferAttribute;
  const pits = Array.from({ length: 9 }, (_, k) => {
    const a = Math.sin(seed * 91 + k * 37.7) * 43758.5, b = Math.sin(seed * 17 + k * 71.3) * 24634.6;
    const z = (a - Math.floor(a)) * 2 - 1, l = (b - Math.floor(b)) * 6.283, r = Math.sqrt(1 - z * z);
    return { d: new Vector3(r * Math.cos(l), z, r * Math.sin(l)), w: 0.2 + 0.3 * (b - Math.floor(b)) };
  });
  const v = new Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    let r = 1 + 0.07 * Math.sin(v.x * 3.1 + seed) * Math.cos(v.y * 2.7 + seed * 2) + 0.05 * Math.sin(v.z * 5.3 + v.x * 2 + seed);
    for (const c of pits) { const a = v.angleTo(c.d) / c.w; if (a < 1.3) r -= a < 1 ? 0.085 * c.w * 2 * (1 - a * a) : -0.02 * (1.3 - a); }
    p.setXYZ(i, v.x * r * scale[0], v.y * r * scale[1], v.z * r * scale[2]);
  }
  g.computeVertexNormals();
  return g;
}

/** Povrch, oblačnost, atmosféra a prstence jednoho tělesa. Používají ho planety i měsíce. */
function Body({ id }: { id: BodyId }) {
  const gl = useThree((s) => s.gl);
  const planet = isMoon(id) ? null : (id as PlanetId);
  const moon = isMoon(id) ? MOON_CFG[id] : null;
  const cfg = planet ? PLANET_CFG[planet] : null;
  const look: Look = planet ? LOOK[planet] : { style: 0, bump: 1.6, soft: 0, ambient: 0.022, ...MOON_LOOK[id as MoonId] };
  const atmo = ATMO[id];
  const ring = planet ? RINGS[planet] : undefined;
  const isEarth = id === "earth";
  // velké mapy až ve chvíli, kdy se na těleso uživatel dívá
  const wantHi = useSimulationStore((s) => s.selected === id);

  const spin = useRef<Group>(null!);
  const root = useRef<Group>(null!);
  const atmoRef = useRef<Mesh>(null);

  const m = useMemo(() => {
    const occ = [0, 1, 2, 3].map(() => new Vector4());
    const shared = {
      uSun: { value: new Vector3(1, 0, 0) }, uCam: { value: new Vector3() }, uRot: { value: new Matrix3() },
      uPole: { value: new Vector3(0, 1, 0) }, uTime: { value: 0 }, uOcc: { value: occ }, uCloudShift: { value: 0 }, uDetail: { value: 0 },
    };
    const color = cfg?.color ?? moon!.color;
    const surface = new ShaderMaterial({
      vertexShader: bodyVertex, fragmentShader: bodyFragment,
      uniforms: {
        ...shared,
        uMap: { value: solid(color) as Texture }, uNight: { value: black as Texture }, uNormal: { value: flat as Texture }, uSpec: { value: black as Texture }, uClouds: { value: black as Texture },
        uRingMap: { value: black as Texture }, uRing: { value: new Vector3() },
        uTint: { value: new Color(look.tint ?? "#ffffff") }, uRim: { value: new Vector3(...(look.rim ?? [0, 0, 0])) },
        uBump: { value: look.bump }, uSoft: { value: look.soft }, uAmbient: { value: look.ambient }, uSat: { value: look.sat ?? 1 },
        uStyle: { value: look.style }, uHover: { value: 0 }, uTexel: { value: 1 / 2048 },
      },
    });
    const clouds = isEarth ? new ShaderMaterial({
      vertexShader: bodyVertex, fragmentShader: cloudFragment, transparent: true, depthWrite: false, side: DoubleSide,
      uniforms: { ...shared, uMap: { value: black as Texture }, uSunObj: { value: new Vector3() }, uAmbient: { value: look.ambient } },
    }) : null;
    const air = atmo ? new ShaderMaterial({
      vertexShader: atmoVertex, fragmentShader: atmoFragment, transparent: true, depthWrite: false,
      blending: CustomBlending, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor,
      uniforms: {
        uSun: shared.uSun, uCam: shared.uCam, uOcc: shared.uOcc, uTau: { value: new Vector3(...atmo.tau) }, uH: { value: atmo.hFar ?? atmo.h },
        uTop: { value: 1 + atmo.h * 8 }, uPower: { value: atmo.power }, uMie: { value: atmo.mie }, uGlow: { value: new Vector3(...(atmo.glow ?? [0, 0, 0])) },
      },
    }) : null;
    const rings = ring ? new ShaderMaterial({
      vertexShader: ringVertex, fragmentShader: ringFragment, transparent: true, depthWrite: false, side: DoubleSide, blending: NormalBlending,
      uniforms: { uSun: shared.uSun, uCam: shared.uCam, uPole: shared.uPole, uRot: { value: new Matrix3() }, uMap: { value: black as Texture }, uRange: { value: new Vector2(...ring.range) }, uKind: { value: ring.kind }, uFlat: { value: 0.96 } },
    }) : null;
    return { shared, surface, clouds, air, rings };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const geo = useMemo(() => {
    if (moon?.irregular) return irregularGeometry(moon.irregular, moon.phase);
    if (isEarth) return new SphereGeometry(1, 512, 256);
    return planet ? new SphereGeometry(1, 192, 96) : new SphereGeometry(1, 96, 48);
  }, [isEarth, moon, planet]);
  const ringGeo = useMemo(() => {
    if (!ring) return null;
    const g = new RingGeometry(ring.range[0], ring.range[1], 256, 1);
    g.rotateX(-Math.PI / 2);
    return g;
  }, [ring]);

  const u = m.surface.uniforms;
  const tex = cfg?.texture ?? moon!.texture;
  const hiLoaded = useTextureInto(`${tex}_hi`, gl, (t) => { u.uMap.value = t; u.uTexel.value = 1 / 4096; }, true, !!cfg?.hi && wantHi);
  const moonHi = useTextureInto("moon_hi", gl, (t) => { u.uMap.value = t; u.uTexel.value = 1 / 4096; }, true, id === "moon" && wantHi);
  useTextureInto(cfg || id === "moon" ? `${tex}_2k` : tex, gl, (t) => { if (!hiLoaded && !moonHi) u.uMap.value = t; });
  useTextureInto(isEarth ? "earth_night_hi" : null, gl, (t) => { u.uNight.value = t; });
  useTextureInto(isEarth ? "earth_normal" : null, gl, (t) => { u.uNormal.value = t; }, false);
  useTextureInto(isEarth ? "earth_spec" : null, gl, (t) => { u.uSpec.value = t; }, false);
  useTextureInto(isEarth ? "earth_clouds_2k" : null, gl, (t) => { u.uClouds.value = t; if (m.clouds!.uniforms.uMap.value === black) m.clouds!.uniforms.uMap.value = t; }, false);
  useTextureInto(isEarth ? "earth_clouds_hi" : null, gl, (t) => { m.clouds!.uniforms.uMap.value = t; }, false, wantHi);
  useTextureInto(ring?.kind === 0 ? "saturn_ring.png" : null, gl, (t) => {
    m.rings!.uniforms.uMap.value = t; u.uRingMap.value = t;
    u.uRing.value.set(ring!.range[0], ring!.range[1], 0.88);
  });

  useEffect(() => () => { geo.dispose(); ringGeo?.dispose(); }, [geo, ringGeo]);

  const moons = useMemo(() => (planet ? MOONS.filter((k) => MOON_CFG[k].parent === planet) : []), [planet]);

  useFrame(({ camera }) => {
    const b = sim.bodies[id];
    root.current.position.copy(b.pos);
    root.current.scale.setScalar(b.radius);
    spin.current.quaternion.copy(b.quat);
    const s = m.shared;
    s.uSun.value.copy(b.pos).negate().normalize();
    s.uCam.value.copy(camera.position).sub(b.pos).divideScalar(b.radius);
    s.uRot.value.copy(b.rot);
    s.uPole.value.copy(b.pole);
    s.uTime.value = sim.clock;
    const camR = s.uCam.value.length();
    if (cfg?.flatten) {
      // posuneme do matice rotace i zploštění, aby osvětlení i stíny seděly na elipsoid
      spin.current.scale.set(1, cfg.flatten, 1);
    }
    // Daleké těleso má na obrazovce pár pixelů: nekreslíme zbytečné vrstvy.
    const visible = camR < 2500;
    if (m.air && atmoRef.current) {
      const alt = (camR - 1) * b.radiusKm;
      if (atmo!.hFar) m.air.uniforms.uH.value = atmo!.h + (atmo!.hFar - atmo!.h) * smooth(800, 9000, alt);
      const H = m.air.uniforms.uH.value;
      m.air.uniforms.uTop.value = 1 + H * 9;
      const inside = camR < (1 + H * 9) * 1.006;
      m.air.side = inside ? BackSide : FrontSide;
      m.air.depthTest = !inside;
      atmoRef.current.visible = visible;
    }
    // zastínění měsíci / planetou
    const occ = s.uOcc.value;
    if (moon) {
      const p = sim.bodies[moon.parent];
      const on = id === "moon" ? sim.earthShadowOnMoon : 1;
      tmp.copy(p.pos).sub(b.pos).divideScalar(b.radius);
      occ[0].set(tmp.x, tmp.y, tmp.z, on ? p.radius / b.radius : 0);
    } else {
      for (let k = 0; k < 4; k++) {
        const mn = moons[k];
        if (!mn) { occ[k].w = 0; continue; }
        const mb = sim.bodies[mn];
        const on = mn === "moon" ? sim.moonShadowOnEarth : 1;
        tmp.copy(mb.pos).sub(b.pos).divideScalar(b.radius);
        occ[k].set(tmp.x, tmp.y, tmp.z, on ? (mn === "moon" ? 0.11 : mb.radius / b.radius) : 0);
      }
    }
    u.uHover.value += ((sim.hovered === id ? 1 : 0) - u.uHover.value) * 0.15;
    if (isEarth) {
      const alt = (camR - 1) * 6371;
      s.uDetail.value = 1 - smooth(150, 1400, alt);
      s.uCloudShift.value = (daysSinceJ2000(sim.time) * 0.035) % 1;
      m.clouds!.uniforms.uSunObj.value.copy(s.uSun.value).applyQuaternion(tmpQ.copy(b.quat).invert());
    }
    if (m.rings) m.rings.uniforms.uRot.value.setFromMatrix4(tmpM.makeRotationFromQuaternion(b.axis));
  });

  return (
    <group ref={root}>
      <group ref={spin}>
        <mesh geometry={geo} material={m.surface} frustumCulled={false} />
        {m.clouds && <mesh geometry={geo} material={m.clouds} scale={1 + 4 / 6371} renderOrder={2} />}
      </group>
      {m.air && (
        <mesh ref={atmoRef} material={m.air} renderOrder={5} frustumCulled={false}>
          <sphereGeometry args={[1, 128, 64]} />
        </mesh>
      )}
      {m.rings && ringGeo && <AxisGroup id={id}><mesh geometry={ringGeo} material={m.rings} renderOrder={4} /></AxisGroup>}
    </group>
  );
}

const tmpQ = new Quaternion();
const tmpM = new Matrix4();

function AxisGroup({ id, children }: { id: BodyId; children: React.ReactNode }) {
  return <group quaternion={sim.bodies[id].axis}>{children}</group>;
}

/* ---------------- Oběžné dráhy ---------------- */
const SEG = 720;
function orbitMaterial(color: string) {
  return new ShaderMaterial({
    vertexShader: orbitVertex, fragmentShader: orbitFragment, transparent: true, depthWrite: false, side: DoubleSide,
    uniforms: { uColor: { value: new Color(color) }, uPhase: { value: 0 }, uOpacity: { value: 0 }, uBoost: { value: 0 }, uRes: { value: new Vector2(1, 1) }, uWidth: { value: 2.6 } },
  });
}
/** Uzavřená křivka (první bod = poslední) jako pás se dvěma vrcholy na bod. */
function ribbon(points: Float32Array) {
  const n = points.length / 3;
  const pos = new Float32Array(n * 6), next = new Float32Array(n * 6), t = new Float32Array(n * 2), side = new Float32Array(n * 2), idx: number[] = [];
  for (let k = 0; k < n; k++) {
    const p = points.subarray(k * 3, k * 3 + 3), j = k === n - 1 ? 1 : k + 1, q = points.subarray(j * 3, j * 3 + 3);
    pos.set(p, k * 6); pos.set(p, k * 6 + 3); next.set(q, k * 6); next.set(q, k * 6 + 3);
    t[k * 2] = t[k * 2 + 1] = k / (n - 1);
    side[k * 2] = 1; side[k * 2 + 1] = -1;
    if (k < n - 1) { const a = k * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(pos, 3));
  g.setAttribute("aNext", new BufferAttribute(next, 3));
  g.setAttribute("aT", new BufferAttribute(t, 1));
  g.setAttribute("aSide", new BufferAttribute(side, 1));
  g.setIndex(idx);
  return g;
}

function PlanetOrbit({ id }: { id: PlanetId }) {
  const line = useMemo(() => {
    // n+1 bodů, poslední = první, aby stopa plynule přešla přes nulu
    const p = orbitPath(id, daysSinceJ2000(Date.now()), SEG);
    const closed = new Float32Array(p.length + 3);
    closed.set(p); closed.set(p.subarray(0, 3), p.length);
    const l = new Mesh(ribbon(closed), orbitMaterial(PLANET_CFG[id].color));
    l.frustumCulled = false;
    l.renderOrder = 1;
    return l;
  }, [id]);
  useFrame(({ camera, size }) => {
    const s = useSimulationStore.getState();
    const b = sim.bodies[id];
    (line.material as ShaderMaterial).uniforms.uRes.value.set(size.width, size.height);
    line.scale.setScalar(sim.orbitScale[id]);
    const mat = line.material as ShaderMaterial;
    const active = sim.hovered === id || s.selected === id;
    const dist = camera.position.distanceTo(b.pos) / b.radius;
    // u samotné planety by čára řezala záběr
    const near = s.selected && s.selected !== "sun" ? smooth(6, 60, dist) * 0.5 * (s.selected === "earth" ? smooth(2000, 9000, sim.earthAlt) : 1) : 1;
    const target = s.orbits ? (active ? 0.95 : 0.5) * near : 0;
    mat.uniforms.uOpacity.value += (target - mat.uniforms.uOpacity.value) * 0.12;
    mat.uniforms.uBoost.value += ((active ? 0.7 : 0) - mat.uniforms.uBoost.value) * 0.12;
    mat.uniforms.uPhase.value = orbitPhase[id];
    line.visible = mat.uniforms.uOpacity.value > 0.004;
  });
  return <primitive object={line} />;
}

function MoonOrbit({ id }: { id: MoonId }) {
  const c = MOON_CFG[id];
  const line = useMemo(() => {
    const n = 257, p = new Float32Array(n * 3);
    for (let k = 0; k < n; k++) { const a = (k / (n - 1)) * 2 * Math.PI; p[k * 3] = Math.cos(a); p[k * 3 + 2] = -Math.sin(a); }
    const l = new Mesh(ribbon(p), orbitMaterial(c.color));
    l.frustumCulled = false;
    l.renderOrder = 1;
    return l;
  }, [c.color]);
  useFrame(({ camera, size }) => {
    const s = useSimulationStore.getState();
    const b = sim.bodies[id], p = sim.bodies[c.parent];
    const dist = camera.position.distanceTo(p.pos) / p.radius;
    const own = camera.position.distanceTo(b.pos) / b.radius;
    const target = s.orbits ? (sim.hovered === id || s.selected === id ? 0.9 : 0.42) * (1 - smooth(18, 34, dist)) * smooth(1.3, 2.4, dist) * smooth(5, 25, own) : 0;
    const mat = line.material as ShaderMaterial;
    mat.uniforms.uOpacity.value += (target - mat.uniforms.uOpacity.value) * 0.12;
    line.visible = mat.uniforms.uOpacity.value > 0.004;
    if (!line.visible) return;
    mat.uniforms.uRes.value.set(size.width, size.height);
    line.position.copy(p.pos);
    line.scale.setScalar(p.radius * c.dist);
    // rovina dráhy: +X k měsíci, +Y pól → natočení měsíce otočené o 180°, fáze je vždy 0
    line.quaternion.copy(b.quat).multiply(flip);
    mat.uniforms.uPhase.value = 0;
    if (c.period < 0) line.scale.z *= -1; // retrográdní oběh: stopa na opačné straně
  });
  return <primitive object={line} />;
}
const flip = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), Math.PI);

export function Planet({ id }: { id: PlanetId }) {
  const moons = MOONS.filter((m) => MOON_CFG[m].parent === id);
  return (
    <>
      <Body id={id} />
      <PlanetOrbit id={id} />
      {moons.map((m) => <group key={m}><Body id={m} /><MoonOrbit id={m} /></group>)}
    </>
  );
}
