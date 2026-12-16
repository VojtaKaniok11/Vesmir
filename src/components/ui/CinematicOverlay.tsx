"use client";
import { useEffect, useRef } from "react";
import { sim } from "@/lib/sim";

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

interface Streak { a: number; r: number; len: number; w: number }

/**
 * Filmové prvky nad scénou: světelné čáry při rychlém přibližování/oddalování (hvězdy „ubíhají“ od středu
 * nebo do středu) a černé pruhy nahoře a dole během dlouhých přeletů. Kreslí se mimo React.
 */
export function CinematicOverlay() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const top = useRef<HTMLDivElement>(null);
  const bottom = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const cv = canvas.current!, ctx = cv.getContext("2d")!;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const streaks: Streak[] = Array.from({ length: 110 }, () => ({ a: Math.random() * Math.PI * 2, r: Math.random(), len: 0.4 + Math.random(), w: 0.5 + Math.random() * 1.2 }));
    let raf = 0, last = performance.now(), level = 0, bars = 0, dirty = true;

    const resize = () => {
      const dpr = Math.min(2, window.devicePixelRatio);
      cv.width = cv.clientWidth * dpr;
      cv.height = cv.clientHeight * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener("resize", resize);

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const fx = sim.camFx;

      // pruhy jen při delších přeletech, s nájezdem a odjezdem
      const flying = fx.t < 1 && fx.dur >= 2.4 && !reduced;
      const want = flying ? smooth(0, 0.12, fx.t) * (1 - smooth(0.8, 1, fx.t)) : 0;
      bars += (want - bars) * (1 - Math.exp(-dt * 6));
      const s = bars < 0.003 ? "scaleY(0)" : `scaleY(${bars.toFixed(3)})`;
      if (top.current && top.current.style.transform !== s) { top.current.style.transform = s; bottom.current!.style.transform = s; }

      // čáry: síla podle rychlosti změny vzdálenosti (v řádech za sekundu)
      const target = reduced ? 0 : smooth(1.1, 5, Math.abs(fx.zoom));
      level += (target - level) * (1 - Math.exp(-dt * 8));
      const w = cv.clientWidth, h = cv.clientHeight;
      if (level < 0.01) {
        if (dirty) { ctx.clearRect(0, 0, w, h); dirty = false; }
        return;
      }
      dirty = true;
      ctx.clearRect(0, 0, w, h);
      const cx = w / 2 + fx.cx, cy = h / 2 + fx.cy;
      const R = Math.hypot(w, h) * 0.6;
      const inward = fx.zoom > 0; // oddalování: hvězdy se stahují do středu
      const speed = Math.min(6, Math.abs(fx.zoom)) * 0.28;
      ctx.globalCompositeOperation = "lighter";
      ctx.lineCap = "round";
      for (const st of streaks) {
        st.r *= Math.exp((inward ? -1 : 1) * speed * dt * (0.6 + st.len));
        if (st.r > 1) { st.r = 0.06 + Math.random() * 0.2; st.a = Math.random() * Math.PI * 2; }
        if (st.r < 0.05) { st.r = 0.7 + Math.random() * 0.3; st.a = Math.random() * Math.PI * 2; }
        const r0 = st.r * R, r1 = r0 * (1 + level * st.len * 0.35);
        const ca = Math.cos(st.a), sa = Math.sin(st.a);
        const fade = smooth(0.08, 0.35, st.r) * level;
        const g = ctx.createLinearGradient(cx + ca * r0, cy + sa * r0, cx + ca * r1, cy + sa * r1);
        g.addColorStop(inward ? 1 : 0, "rgba(160,190,255,0)");
        g.addColorStop(inward ? 0 : 1, `rgba(215,228,255,${(0.55 * fade).toFixed(3)})`);
        ctx.strokeStyle = g;
        ctx.lineWidth = st.w;
        ctx.beginPath();
        ctx.moveTo(cx + ca * r0, cy + sa * r0);
        ctx.lineTo(cx + ca * r1, cy + sa * r1);
        ctx.stroke();
      }
      ctx.globalCompositeOperation = "source-over";
    };
    raf = requestAnimationFrame(frame);
    return () => { cancelAnimationFrame(raf); window.removeEventListener("resize", resize); };
  }, []);

  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 z-[5]">
      <canvas ref={canvas} className="absolute inset-0 size-full" />
      <div ref={top} className="letterbox top" />
      <div ref={bottom} className="letterbox bottom" />
    </div>
  );
}
