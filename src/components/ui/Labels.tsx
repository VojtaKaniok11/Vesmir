"use client";
import { Plane, Satellite } from "lucide-react";
import type { CSSProperties, ReactNode } from "react";
import { EARTH_LAYERS } from "@/data/atmosphereLayers";
import { MOONS, MOON_CFG, PLANETS, bodyColor, bodyName, type BodyId } from "@/data/bodies";
import { PLANE_PARTS, type PlanePart } from "@/data/planeParts";
import { INFO } from "@/data/solarSystemData";
import { sim } from "@/lib/sim";
import { useSimulationStore } from "@/store/useSimulationStore";

/** Polohu štítků každý snímek nastavuje LabelProjector ve scéně; atribut data-on spouští animaci odhalení. */
function Anchor({ id, className = "label", children }: { id: string; className?: string; children: ReactNode }) {
  return (
    <div
      className={className}
      ref={(el) => {
        if (el) sim.labels.set(id, el);
        return () => { sim.labels.delete(id); };
      }}
    >
      {children}
    </div>
  );
}

/** Krátký podtitul pod jménem: kategorie a vzdálenost, ať je i z přehledu hned co číst. */
function subtitle(id: BodyId) {
  const i = INFO[id];
  if (id === "sun") return "Hvězda · střed soustavy";
  return i.physical.distanceAu ? `${i.category} · ${i.physical.distanceAu}` : i.category;
}

function BodyLabel({ id, moon }: { id: BodyId; moon?: boolean }) {
  const select = useSimulationStore((s) => s.select);
  const active = useSimulationStore((s) => s.hovered === id);
  const color = bodyColor(id);
  return (
    <Anchor id={id} className="label tag-anchor">
      <button
        tabIndex={-1}
        onClick={() => select(id)}
        onPointerEnter={() => useSimulationStore.getState().set({ hovered: id })}
        onPointerLeave={() => useSimulationStore.getState().set({ hovered: sim.hovered })}
        data-active={active ? "1" : "0"}
        className={`tag pointer-events-auto ${moon ? "tag-moon" : ""}`}
        style={{ "--c": color } as CSSProperties}
      >
        <span className="tag-stem" />
        <span className="tag-body">
          <span className="tag-name">{bodyName(id)}</span>
          {!moon && <span className="tag-sub">{subtitle(id)}</span>}
          <span className="tag-rule" />
          <span className="tag-more">
            <span className="block">{INFO[id].tagline}</span>
            <span className="mt-1 block text-[10px] uppercase tracking-[0.14em] text-white/50">Klikněte pro detail</span>
          </span>
        </span>
      </button>
    </Anchor>
  );
}

/** Letadlo a ISS: stejný styl jako tělesa, ikona, dva řádky údajů a zajímavost po najetí myší. */
function CraftLabel({ id, icon, color, title, sub, more }: { id: "iss" | "plane"; icon: ReactNode; color: string; title: string; sub: string; more: string }) {
  const setView = useSimulationStore((s) => s.setView);
  const active = useSimulationStore((s) => s.hovered === id);
  return (
    <Anchor id={id} className="label tag-anchor">
      <span className="tag-ping" style={{ "--c": color } as CSSProperties} />
      <button
        tabIndex={-1}
        onClick={() => setView(id)}
        onPointerEnter={() => useSimulationStore.getState().set({ hovered: id })}
        onPointerLeave={() => useSimulationStore.getState().set({ hovered: sim.hovered })}
        data-active={active ? "1" : "0"}
        className="tag tag-craft pointer-events-auto"
        style={{ "--c": color } as CSSProperties}
      >
        <span className="tag-stem" />
        <span className="tag-body">
          <span className="tag-name flex items-center gap-1.5">{icon}{title}</span>
          <span className="tag-sub nums">{sub}</span>
          <span className="tag-rule" />
          <span className="tag-more">
            <span className="block">{more}</span>
            <span className="mt-1 block text-[10px] uppercase tracking-[0.14em] text-white/50">Klikněte pro sledování</span>
          </span>
        </span>
      </button>
    </Anchor>
  );
}

/** Štítek dílu rozloženého letadla: číslo, název, krátký popis; vysvětlení po najetí myší. */
function PartLabel({ part, n }: { part: PlanePart; n: number }) {
  const key = `part-${part.id}`;
  const active = useSimulationStore((s) => s.hovered === key);
  return (
    <Anchor id={key} className="label tag-anchor">
      <span className="tag-ping" style={{ "--c": part.color } as CSSProperties} />
      <span
        ref={(el) => { if (el?.parentElement) el.parentElement.dataset.side = part.side; }}
        onPointerEnter={() => useSimulationStore.getState().set({ hovered: key })}
        onPointerLeave={() => useSimulationStore.getState().set({ hovered: null })}
        data-active={active ? "1" : "0"}
        className="tag tag-part pointer-events-auto"
        style={{ "--c": part.color } as CSSProperties}
      >
        <span className="tag-stem" />
        <span className="tag-body">
          <span className="tag-name"><span className="nums mr-1.5 opacity-60">{String(n).padStart(2, "0")}</span>{part.name}</span>
          <span className="tag-sub">{part.short}</span>
          <span className="tag-rule" />
          <span className="tag-more"><span className="block">{part.text}</span></span>
        </span>
      </span>
    </Anchor>
  );
}

export function Labels() {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      <Anchor id="reticle" className="label reticle-anchor">
        <div className="reticle"><i /><i /><i /><i /></div>
      </Anchor>
      {EARTH_LAYERS.map((l, i) => (
        <Anchor key={l.id} id={`layer-${l.id}`} className="label layer-anchor">
          <div className="layer" style={{ "--c": l.color, "--i": i } as CSSProperties}>
            <span className="layer-fill" />
            <span className="layer-band" />
            <svg className="layer-link" width="1" height="1" aria-hidden><path d="" /></svg>
            <div className="layer-tag">
              <span className="layer-here">Jste zde</span>
              <span className="font-semibold" style={{ color: l.color }}>{l.name}</span>
              <span className="nums text-slate-200"> {l.from.toLocaleString("cs")}–{l.to.toLocaleString("cs")} km</span>
              <span className="hidden text-slate-300 md:inline"> · {l.note}</span>
              <span className="layer-shine" />
            </div>
          </div>
        </Anchor>
      ))}
      {(["sun", ...PLANETS] as BodyId[]).map((id) => <BodyLabel key={id} id={id} />)}
      {MOONS.map((id) => <BodyLabel key={id} id={id} moon={!!MOON_CFG[id]} />)}
      {PLANE_PARTS.map((p, i) => <PartLabel key={p.id} part={p} n={i + 1} />)}
      <CraftLabel
        id="iss" color="#6ee7b7" title="Stanice ISS"
        icon={<Satellite size={13} className="shrink-0" />}
        sub="408 km · 27 600 km/h · oběh 92 min"
        more="Největší stavba ve vesmíru, velká jako fotbalové hřiště. Za den Zemi obletí 16×, posádka tedy vidí 16 východů Slunce."
      />
      <CraftLabel
        id="plane" color="#7dd3fc" title="Dopravní letadlo"
        icon={<Plane size={13} className="shrink-0" />}
        sub="10,5 km · 900 km/h · troposféra"
        more="Letí těsně pod horní hranicí troposféry. Vzduch je tu třikrát řidší než u země, takže motory spotřebují méně paliva. Venku bývá kolem −50 °C."
      />
    </div>
  );
}
