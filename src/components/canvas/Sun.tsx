"use client";
import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import { AdditiveBlending, Group, Matrix3, Mesh, ShaderMaterial, Vector3 } from "three";
import { bodyVertex, coronaFragment, coronaVertex, sunFragment } from "@/lib/shaders";
import { sim } from "@/lib/sim";

const SIZE = 5;

export function Sun() {
  const root = useRef<Group>(null!);
  const ball = useRef<Mesh>(null!);
  const halo = useRef<Mesh>(null!);
  const { surface, corona } = useMemo(() => ({
    surface: new ShaderMaterial({
      vertexShader: bodyVertex, fragmentShader: sunFragment,
      uniforms: { uRot: { value: new Matrix3() }, uCam: { value: new Vector3() }, uTime: { value: 0 }, uNear: { value: 0 } },
    }),
    corona: new ShaderMaterial({
      vertexShader: coronaVertex, fragmentShader: coronaFragment, transparent: true, depthWrite: false, blending: AdditiveBlending,
      uniforms: { uTime: { value: 0 }, uSize: { value: SIZE }, uLimb: { value: 1 } },
    }),
  }), []);

  useFrame(({ camera }) => {
    const b = sim.bodies.sun;
    root.current.scale.setScalar(b.radius);
    ball.current.quaternion.copy(b.quat);
    surface.uniforms.uRot.value.setFromMatrix4(ball.current.matrixWorld).multiplyScalar(1 / b.radius);
    surface.uniforms.uCam.value.copy(camera.position).divideScalar(b.radius);
    surface.uniforms.uTime.value = corona.uniforms.uTime.value = sim.clock;
    const d = camera.position.length() / b.radius;
    surface.uniforms.uNear.value = d < 2.4 ? 1 : 0; // jemná granulace jen zblízka, z dálky by zrnila
    // zblízka je viditelný okraj koule blíž ke kameře než střed, koróna se musí posunout s ním
    corona.uniforms.uLimb.value = d > 1.02 ? d / Math.sqrt(d * d - 1) : 5;
    halo.current.lookAt(camera.position);
  });

  return (
    <group ref={root}>
      <mesh ref={ball} material={surface}><sphereGeometry args={[1, 160, 80]} /></mesh>
      <mesh ref={halo} material={corona} scale={SIZE * 2} renderOrder={3}><planeGeometry args={[1, 1]} /></mesh>
      <pointLight intensity={3.4} decay={0} color="#fff4e2" />
    </group>
  );
}
