/** Díly dopravního letadla pro rozložený pohled. Pořadí = pořadí, v jakém se díly rozjedou. */
export interface PlanePart {
  id: "nose" | "fuselage" | "wings" | "flaps" | "engines" | "hstab" | "fin" | "gear";
  name: string;
  short: string;
  text: string;
  color: string;
  /** na kterou stranu od dílu se štítek otočí */
  side: "ne" | "nw" | "se" | "sw";
}

export const PLANE_PARTS: PlanePart[] = [
  {
    id: "nose", name: "Kokpit", short: "pilotní kabina a radar", color: "#7dd3fc", side: "nw",
    text: "Pracoviště dvou pilotů. Ve špičce pod kompozitním krytem je meteoradar, který hlídá bouřky stovky kilometrů před letadlem.",
  },
  {
    id: "fuselage", name: "Trup", short: "přetlaková kabina", color: "#e2e8f0", side: "ne",
    text: "Válec z hliníku a kompozitů. Uvnitř se udržuje tlak jako ve výšce asi 2 km, venku je v letové hladině jen čtvrtina tlaku u země.",
  },
  {
    id: "wings", name: "Křídla", short: "vztlak a nádrže s palivem", color: "#a5b4fc", side: "nw",
    text: "Profil křídla vytváří nad sebou nižší tlak než pod sebou, a to letadlo nese. Uvnitř křídel jsou nádrže s palivem, zahnuté konce šetří palivo.",
  },
  {
    id: "flaps", name: "Klapky a křidélka", short: "ovládání vztlaku a náklonu", color: "#fcd34d", side: "sw",
    text: "Klapky se při vzletu a přistání vysunou dozadu a dolů, křídlo je pak větší a letadlo může letět pomaleji. Křidélka na koncích naklánějí letadlo do zatáčky.",
  },
  {
    id: "engines", name: "Motory", short: "dvouproudové turbíny", color: "#fda4af", side: "se",
    text: "Velký ventilátor vpředu žene většinu vzduchu kolem horkého jádra a dává většinu tahu. Jádro stlačí vzduch, spálí v něm palivo a roztáčí ventilátor.",
  },
  {
    id: "hstab", name: "Vodorovné ocasní plochy", short: "stabilizátor a výškovka", color: "#86efac", side: "ne",
    text: "Drží letadlo vodorovně jako opeření šípu. Výškovka na zadní hraně zvedá nebo sklání příď, tak pilot stoupá a klesá.",
  },
  {
    id: "fin", name: "Svislá ocasní plocha", short: "kýl a směrovka", color: "#93c5fd", side: "ne",
    text: "Kýl brání tomu, aby se letadlo stáčelo do stran. Směrovka na jeho zadní hraně otáčí příď doleva a doprava.",
  },
  {
    id: "gear", name: "Podvozek", short: "za letu zatažený", color: "#cbd5e1", side: "sw",
    text: "Za letu je schovaný v trupu a křídlech. Při přistání unese celou váhu letadla a brzdy hlavních kol se rozžhaví na stovky stupňů.",
  },
];
