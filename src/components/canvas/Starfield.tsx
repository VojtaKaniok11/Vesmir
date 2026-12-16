"use client";
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import { AdditiveBlending, BackSide, BufferAttribute, BufferGeometry, Color, Group, ShaderMaterial } from "three";
import { equatorialToScene, galacticQuaternion } from "@/lib/astro";
import { sim } from "@/lib/sim";
import { solid, useTextureInto } from "@/lib/textures";

const RADIUS = 60000;

/** Barva hvězdy z barevného indexu B−V. */
function starColor(bv: number, c: Color) {
  const t = Math.max(-0.3, Math.min(1.8, bv));
  if (t < 0.1) c.setRGB(0.62 + (t + 0.3) * 0.7, 0.75 + (t + 0.3) * 0.5, 1);
  else if (t < 0.6) c.setRGB(0.95 + t * 0.08, 0.97, 1 - (t - 0.1) * 0.3);
  else c.setRGB(1, 0.94 - (t - 0.6) * 0.28, 0.82 - (t - 0.6) * 0.42);
  return c;
}

const vertex = /* glsl */ `
attribute float aSize; attribute float aSeed; attribute vec3 aColor;
uniform float uTime, uPx; varying vec3 vC; varying float vA;
void main(){
  vec4 mv = modelViewMatrix * vec4(position, 1.);
  gl_Position = projectionMatrix * mv;
  float tw = 1. + .22*sin(uTime*(1.3 + aSeed*3.) + aSeed*60.) * sin(uTime*.7 + aSeed*21.);
  float s = aSize * uPx;
  vA = min(1., s/1.6) * tw; vC = aColor;
  gl_PointSize = max(s, 1.6);
}`;
const fragment = /* glsl */ `
varying vec3 vC; varying float vA;
void main(){
  float d = length(gl_PointCoord - .5)*2.;
  float a = exp(-d*d*5.) + .12*smoothstep(1., 0., d);
  gl_FragColor = vec4(vC * a * vA * 1.25, 1.);
}`;

function points(n: number) {
  const g = new BufferGeometry();
  return { g, pos: new Float32Array(n * 3), col: new Float32Array(n * 3), size: new Float32Array(n), seed: new Float32Array(n) };
}
function finish({ g, pos, col, size, seed }: ReturnType<typeof points>) {
  g.setAttribute("position", new BufferAttribute(pos, 3));
  g.setAttribute("aColor", new BufferAttribute(col, 3));
  g.setAttribute("aSize", new BufferAttribute(size, 1));
  g.setAttribute("aSeed", new BufferAttribute(seed, 1));
  return g;
}

export function Starfield() {
  const gl = useThree((s) => s.gl);
  const [real, setReal] = useState<BufferGeometry | null>(null);
  const far = useRef<Group>(null!);
  const near = useRef<Group>(null!);

  useEffect(() => {
    // skutečný katalog 5 044 hvězd viditelných pouhým okem: souhvězdí odpovídají obloze
    fetch("/data/stars.json").then((r) => r.json()).then((a: number[]) => {
      const n = a.length / 4, p = points(n), c = new Color();
      for (let i = 0; i < n; i++) {
        equatorialToScene(a[i * 4], a[i * 4 + 1]).multiplyScalar(RADIUS).toArray(p.pos, i * 3);
        const mag = a[i * 4 + 2];
        starColor(a[i * 4 + 3], c).multiplyScalar(Math.min(2.6, 0.5 + Math.pow(10, -0.16 * (mag - 2.6)))).toArray(p.col, i * 3);
        p.size[i] = Math.max(1.5, 6.6 - mag * 0.95);
        p.seed[i] = (i * 0.618) % 1;
      }
      setReal(finish(p));
    }).catch(() => {});
  }, []);

  const faint = useMemo(() => {
    const n = 11000, p = points(n), c = new Color();
    let s = 7;
    const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < n; i++) {
      const z = r() * 2 - 1, l = r() * 6.2832, q = Math.sqrt(1 - z * z), d = RADIUS * (0.7 + 0.5 * r());
      p.pos.set([q * Math.cos(l) * d, z * d, q * Math.sin(l) * d], i * 3);
      starColor(r() * 1.6 - 0.2, c).multiplyScalar(0.35 + 0.5 * r()).toArray(p.col, i * 3);
      p.size[i] = 1.1 + r() * 0.9;
      p.seed[i] = r();
    }
    return finish(p);
  }, []);

  const mat = useMemo(() => new ShaderMaterial({ vertexShader: vertex, fragmentShader: fragment, transparent: false /* kreslí se před planetami */, depthWrite: false, depthTest: false, blending: AdditiveBlending, uniforms: { uTime: { value: 0 }, uPx: { value: 1 } } }), []);
  const sky = useMemo(() => new ShaderMaterial({
    side: BackSide, depthWrite: false, depthTest: false,
    uniforms: { uMap: { value: solid("#000000") } },
    vertexShader: `varying vec2 vUv; void main(){ vUv = vec2(1.-uv.x, uv.y); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `varying vec2 vUv; uniform sampler2D uMap; void main(){ vec3 c = texture2D(uMap, vUv).rgb; c = (1. - exp(-c * 9.)) * .2; gl_FragColor = vec4(c * vec3(.95,.95,1.1) + vec3(.0005,.0007,.0014), 1.); }`,
  }), []);
  useTextureInto("milkyway", gl, (t) => { sky.uniforms.uMap.value = t; });
  const q = useMemo(galacticQuaternion, []);

  useFrame(({ camera, gl }) => {
    mat.uniforms.uTime.value = sim.clock;
    mat.uniforms.uPx.value = gl.getPixelRatio();
    far.current.position.copy(camera.position);
    // slabé hvězdy kameru nenásledují úplně, vzniká jemná paralaxa
    near.current.position.copy(camera.position).multiplyScalar(0.72);
  });

  return (
    <>
      <group ref={far} renderOrder={-10}>
        <mesh material={sky} quaternion={q} renderOrder={-10} frustumCulled={false}><sphereGeometry args={[RADIUS * 0.9, 64, 32]} /></mesh>
        {real && <points geometry={real} material={mat} renderOrder={-8} frustumCulled={false} />}
      </group>
      <group ref={near}><points geometry={faint} material={mat} renderOrder={-9} frustumCulled={false} /></group>
    </>
  );
}
