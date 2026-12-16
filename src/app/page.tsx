"use client";
import dynamic from "next/dynamic";
import { ArrivalCard } from "@/components/ui/ArrivalCard";
import { CinematicOverlay } from "@/components/ui/CinematicOverlay";
import { CleanMode } from "@/components/ui/CleanMode";
import { Labels } from "@/components/ui/Labels";
import { LayerInfoCard } from "@/components/ui/LayerInfoCard";
import { PlaneAnatomy } from "@/components/ui/PlaneAnatomy";
import { PlanetEncyclopediaDrawer } from "@/components/ui/PlanetEncyclopediaDrawer";
import { PlanetRail } from "@/components/ui/PlanetRail";
import { TimeControls } from "@/components/ui/TimeControls";
import { TopNavigation } from "@/components/ui/TopNavigation";
import { ZoomScale } from "@/components/ui/ZoomScale";
import { useSimulationStore } from "@/store/useSimulationStore";

const SolarSystemScene = dynamic(() => import("@/components/canvas/SolarSystemScene"), { ssr: false });

export default function Home() {
  const ready = useSimulationStore((s) => s.ready);
  const clean = useSimulationStore((s) => s.clean);
  return (
    <main className="fixed inset-0 overflow-hidden select-none">
      <h1 className="sr-only">Interaktivní 3D model Sluneční soustavy</h1>
      <div className="absolute inset-0"><SolarSystemScene /></div>
      <Labels />
      <CinematicOverlay />
      <ArrivalCard />
      {/* ovládací lišty; v čistém pohledu odjedou pryč, popisky a vysvětlivky ve scéně zůstanou */}
      <LayerInfoCard />
      <PlaneAnatomy />
      <ZoomScale />
      <div className={`ui-layer pointer-events-none absolute inset-0 ${clean ? "ui-hidden" : ""}`} aria-hidden={clean}>
        <TopNavigation />
        <PlanetRail />
        <TimeControls />
      </div>
      <PlanetEncyclopediaDrawer />
      <CleanMode />
      <div
        aria-hidden={ready}
        className={`pointer-events-none absolute inset-0 grid place-items-center bg-[#010207] transition-opacity duration-1000 ${ready ? "opacity-0" : "opacity-100"}`}
      >
        <p className="text-sm text-slate-300">Načítám Sluneční soustavu…</p>
      </div>
    </main>
  );
}
