export interface AirLayer {
  id: string;
  name: string;
  from: number;
  to: number;
  note: string;
  color: string;
  /** teplota na spodní a horní hranici vrstvy, °C (u exosféry přibližně) */
  temp: [number, number];
  /** podíl hmotnosti celé atmosféry, % */
  mass: string;
  lead: string;
  facts: string[];
}

/** Vrstvy zemské atmosféry (km), odspodu. */
export const EARTH_LAYERS: AirLayer[] = [
  {
    id: "troposfera", name: "Troposféra", from: 0, to: 12, note: "počasí, mraky a letecká doprava", color: "#9fd0ff",
    temp: [15, -56], mass: "75 %",
    lead: "Vrstva, ve které žijeme. Vzniká v ní všechno počasí.",
    facts: [
      "S každým kilometrem výšky se ochladí asi o 6,5 °C.",
      "Obsahuje skoro všechnu vodní páru, proto se mraky drží tady.",
      "Dopravní letadla létají u její horní hranice, nad bouřkami.",
    ],
  },
  {
    id: "stratosfera", name: "Stratosféra", from: 12, to: 50, note: "ozonová vrstva, meteorologické balony", color: "#7fb2ff",
    temp: [-56, -2], mass: "20 %",
    lead: "Klidná a suchá vrstva s ozonovým štítem.",
    facts: [
      "S výškou se tu otepluje: ozon pohlcuje ultrafialové záření a hřeje.",
      "Vzduch se skoro nepromíchává, popel ze sopek tu vydrží roky.",
      "Meteorologické balony vystoupají až do 35 km, než prasknou.",
    ],
  },
  {
    id: "mezosfera", name: "Mezosféra", from: 50, to: 85, note: "shoří tu většina meteorů", color: "#9a9bff",
    temp: [-2, -90], mass: "0,1 %",
    lead: "Nejchladnější místo na Zemi, až −90 °C.",
    facts: [
      "Tady se rozžhaví a shoří většina meteorů, které vidíme jako padající hvězdy.",
      "Za letních nocí tu svítí nejvyšší mraky, stříbřité noční oblaka.",
      "Pro letadla je moc vysoko a pro družice moc nízko, proto se zkoumá nejhůř.",
    ],
  },
  {
    id: "termosfera", name: "Termosféra", from: 85, to: 700, note: "polární záře a dráha ISS (408 km)", color: "#7fe0b8",
    temp: [-90, 1500], mass: "méně než 0,01 %",
    lead: "Teplota přes 1 000 °C, a přesto by vám byla zima.",
    facts: [
      "Částic je tak málo, že teplo skoro nepředají. Teploměr by ukazoval mráz.",
      "Svítí v ní polární záře: zelená kolem 100–250 km, červená výš.",
      "Obíhá tu stanice ISS a stovky dalších družic.",
    ],
  },
  {
    id: "exosfera", name: "Exosféra", from: 700, to: 10000, note: "přechod do meziplanetárního prostoru", color: "#c3cbe0",
    temp: [1500, 1500], mass: "stopové množství",
    lead: "Poslední zbytky vzduchu, které pozvolna unikají do vesmíru.",
    facts: [
      "Atomy vodíku a helia tu létají kilometry, než do něčeho narazí.",
      "Nejlehčí z nich unikají gravitaci Země navždy.",
      "Nemá ostrou hranici, pozvolna přechází v meziplanetární prostor.",
    ],
  },
];
