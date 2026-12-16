import type { BodyId } from "./bodies";

export type DemoId = "seasons" | "eclipses" | "greenhouse" | "storms" | "rings" | "compare";

export interface Gas { name: string; pct: number; label?: string; color: string }
export interface Layer { name: string; range: string; note: string }
export interface Feature { name: string; text: string }
export interface Photo { src: string; title: string; text: string; credit: string }
export interface Physical {
  orbit: string;
  orbitSpeed: string;
  distance: string;
  distanceAu?: string;
  day: string;
  tilt: number;
  diameterKm: number;
  gravity: string;
  temperature: string;
}

export interface BodyInfo {
  category: string;
  tagline: string;
  intro: string[];
  physical: Physical;
  /** na čem se vzdálenost měří, u měsíců od planety */
  distanceLabel?: string;
  orbitLabel?: string;
  atmosphere?: { summary: string; gases: Gas[]; layers: Layer[] };
  features: Feature[];
  moons?: { total: number; note: string; ids: BodyId[] };
  photos: Photo[];
  demos: DemoId[];
  /** perioda oběhu a rotace ve dnech pro počítadlo */
  periodDays: number;
  rotationDays: number;
}

const G = { N2: "#6f9bff", O2: "#79e0d0", CO2: "#e79a5b", H2: "#8fc7ff", He: "#f3d27a", CH4: "#7fd88f", Ar: "#b79bff", SO2: "#e8dc6a", other: "#8a93a6" };
const img = (n: string) => `/gallery/${n}.webp`;

export const INFO: Record<BodyId, BodyInfo> = {
  sun: {
    category: "Hvězda, žlutý trpaslík (G2V)",
    tagline: "Hvězda, která drží celou soustavu pohromadě.",
    intro: [
      "Slunce obsahuje 99,86 % veškeré hmoty Sluneční soustavy. V jeho jádru se každou sekundu přemění asi 600 milionů tun vodíku na helium a uvolněná energie pak k povrchu putuje desítky tisíc let.",
      "Světlu trvá cesta ze Slunce na Zemi 8 minut a 20 sekund. Slunce je staré zhruba 4,6 miliardy let a přibližně stejně dlouho ještě bude svítit.",
    ],
    physical: { orbit: "asi 230 milionů let kolem středu Galaxie", orbitSpeed: "asi 230 km/s", distance: "asi 26 000 světelných let od středu Galaxie", day: "25 dní na rovníku, asi 35 u pólů", tilt: 7.25, diameterKm: 1391400, gravity: "274 m/s² (28 g)", temperature: "5 500 °C na povrchu, 15 milionů °C v jádru" },
    distanceLabel: "Poloha", orbitLabel: "Oběh",
    atmosphere: {
      summary: "Slunce nemá pevný povrch. To, co vidíme, je fotosféra, tedy vrstva, ze které k nám uniká světlo. Nad ní leží řídká a překvapivě mnohem teplejší atmosféra.",
      gases: [{ name: "Vodík", pct: 73.5, color: G.H2 }, { name: "Helium", pct: 24.9, color: G.He }, { name: "Těžší prvky", pct: 1.6, color: G.other }],
      layers: [
        { name: "Koróna", range: "miliony km", note: "Přes milion °C, pouhým okem viditelná jen při úplném zatmění. Vane z ní sluneční vítr." },
        { name: "Chromosféra", range: "asi 2 000 km", note: "Načervenalá vrstva, ze které vyrůstají protuberance." },
        { name: "Fotosféra", range: "asi 400 km", note: "Viditelný „povrch“ s granulací a skvrnami." },
      ],
    },
    features: [
      { name: "Granulace", text: "Zrnitý povrch tvoří vrcholky konvekčních proudů. Jedna granule má kolem 1 000 km a vydrží asi 10 minut." },
      { name: "Sluneční skvrny", text: "Chladnější místa (asi 3 500 °C), kde silné magnetické pole brzdí proudění tepla. Velké skvrny jsou větší než Země." },
      { name: "Protuberance", text: "Smyčky plazmatu držené magnetickým polem, které dosahují do výšky stovek tisíc kilometrů." },
      { name: "Jedenáctiletý cyklus", text: "Počet skvrn a erupcí kolísá v cyklu dlouhém přibližně 11 let, pokaždé se při něm přepólují magnetické póly." },
    ],
    photos: [
      { src: img("sun1"), title: "Erupce z prosince 2014", text: "Středně silná erupce září v dolní části disku. Snímek v ultrafialovém světle zachycuje plazma o teplotě statisíců stupňů.", credit: "NASA / SDO" },
      { src: img("sun2"), title: "Obří skupina skvrn, 2014", text: "Největší skupina skvrn tehdejšího cyklu, široká asi 130 000 km. Vešlo by se vedle ní deset Zemí.", credit: "NASA / SDO" },
      { src: img("sun3"), title: "Silná erupce na okraji", text: "Tatáž událost ve dvou vlnových délkách. Jasná smyčka sleduje siločáry magnetického pole.", credit: "NASA / SDO, 2017" },
    ],
    demos: ["compare", "eclipses", "seasons"], periodDays: 0, rotationDays: 25.38,
  },

  mercury: {
    category: "Terestrická planeta",
    tagline: "Nejmenší a nejrychlejší planeta, bez ochrany atmosféry.",
    intro: [
      "Merkur je nejblíž Slunci, přesto není nejteplejší. Chybí mu atmosféra, která by teplo udržela, a tak se na jedné planetě střídá žár 430 °C s mrazem −180 °C.",
      "Otáčí se tak pomalu, že jeden sluneční den (od východu do východu Slunce) trvá 176 pozemských dní. To jsou přesně dva merkurovské roky.",
    ],
    physical: { orbit: "88 dní", orbitSpeed: "47,4 km/s", distance: "57,9 milionu km", distanceAu: "0,39 AU", day: "58,6 dne", tilt: 0.03, diameterKm: 4879, gravity: "3,7 m/s² (0,38 g)", temperature: "−180 až 430 °C" },
    atmosphere: {
      summary: "Místo atmosféry má jen nepatrnou exosféru. Atomy do ní vyráží sluneční vítr a mikrometeority a hned zase unikají do vesmíru.",
      gases: [{ name: "Kyslík", pct: 42, color: G.O2 }, { name: "Sodík", pct: 29, color: G.He }, { name: "Vodík", pct: 22, color: G.H2 }, { name: "Helium a další", pct: 7, color: G.other }],
      layers: [{ name: "Exosféra", range: "od povrchu", note: "Tlak asi bilionkrát nižší než na Zemi. Atomy se spolu téměř nesrážejí." }],
    },
    features: [
      { name: "Pánev Caloris", text: "Impaktní pánev o průměru 1 550 km. Náraz byl tak silný, že na opačné straně planety rozlámal krajinu do chaotických kopců." },
      { name: "Led u pólů", text: "Na dně kráterů, kam nikdy nedopadne světlo, leží vodní led. A to pár desítek milionů kilometrů od Slunce." },
      { name: "Smršťující se planeta", text: "Železné jádro zabírá asi 85 % poloměru. Jak chladne, Merkur se scvrkává a kůra se láme do stovky kilometrů dlouhých srázů." },
    ],
    moons: { total: 0, note: "Merkur nemá žádný měsíc. Slunce je příliš blízko a jeho gravitace by ho odtrhla.", ids: [] },
    photos: [
      { src: img("mercury1"), title: "První barevný snímek z oběžné dráhy", text: "Vpravo nahoře září kráter Debussy, jehož světlé paprsky vyvrženého materiálu se táhnou stovky kilometrů.", credit: "NASA / MESSENGER, 2011" },
      { src: img("mercury2"), title: "Dno pánve Caloris", text: "Obří pánev po dopadu zalila láva, do které později narazily menší planetky.", credit: "NASA / MESSENGER" },
      { src: img("mercury3"), title: "Skutečný rozměr Caloris", text: "Přerušované kružnice porovnávají starší odhad velikosti pánve s novým měřením sondy.", credit: "NASA / MESSENGER, 2008" },
    ],
    demos: ["compare", "greenhouse", "seasons"], periodDays: 87.969, rotationDays: 58.646,
  },

  venus: {
    category: "Terestrická planeta",
    tagline: "Nejteplejší planeta, skrytá pod věčnými mraky.",
    intro: [
      "Velikostí je Venuše téměř dvojče Země, ale podmínkami její opak. Hustá atmosféra z oxidu uhličitého drží na povrchu 465 °C, což stačí k roztavení olova.",
      "Otáčí se opačně než většina planet, takže Slunce tu vychází na západě. A dělá to tak pomalu, že její den je delší než její rok.",
    ],
    physical: { orbit: "224,7 dne", orbitSpeed: "35,0 km/s", distance: "108,2 milionu km", distanceAu: "0,72 AU", day: "243 dní, zpětná rotace", tilt: 177.4, diameterKm: 12104, gravity: "8,9 m/s² (0,90 g)", temperature: "průměrně 465 °C" },
    atmosphere: {
      summary: "Tlak na povrchu je 92krát vyšší než na Zemi, stejný jako v hloubce 900 metrů pod mořem. Mraky jsou z kapiček kyseliny sírové.",
      gases: [{ name: "Oxid uhličitý", pct: 96.5, color: G.CO2 }, { name: "Dusík", pct: 3.5, color: G.N2 }, { name: "Oxid siřičitý", pct: 0.015, color: G.SO2 }],
      layers: [
        { name: "Termosféra", range: "nad 120 km", note: "Na noční straně klesá teplota až k −170 °C." },
        { name: "Oblačná vrstva", range: "48–70 km", note: "Mraky kyseliny sírové obíhají planetu za 4 dny, 60krát rychleji, než se točí povrch." },
        { name: "Troposféra", range: "0–48 km", note: "Na povrchu je oxid uhličitý tak stlačený, že se chová napůl jako kapalina." },
      ],
    },
    features: [
      { name: "Maat Mons", text: "Osm kilometrů vysoká sopka. Srovnání radarových snímků z roku 1991 ukázalo změnu jícnu, tedy stopu po nedávné činnosti." },
      { name: "Ištar a Afrodita", text: "Dvě vysočiny velikosti kontinentů. Na Ištar leží Maxwellovo pohoří, 11 km vysoké, s „námrazou“ z kovových sloučenin." },
      { name: "Veněra 13", text: "Sovětská sonda v roce 1982 vydržela na povrchu 127 minut a poslala první barevné fotografie." },
    ],
    moons: { total: 0, note: "Venuše nemá žádný měsíc.", ids: [] },
    photos: [
      { src: img("venus1"), title: "Venuše očima Marineru 10", text: "Vlevo přirozené barvy, vpravo zvýrazněný kontrast, který ukazuje proudění v oblacích.", credit: "NASA / Mariner 10, 1974" },
      { src: img("venus2"), title: "Povrch pod mraky", text: "Globus složený z radarových měření. Oranžový odstín vychází ze snímků sond Veněra, samotná data barvu nemají.", credit: "NASA / Magellan" },
      { src: img("venus3"), title: "Sopka Maat Mons", text: "Počítačový pohled z radarových dat. Výšky jsou pro názornost mnohonásobně zvětšené.", credit: "NASA / Magellan" },
    ],
    demos: ["greenhouse", "compare", "seasons"], periodDays: 224.701, rotationDays: -243.025,
  },

  earth: {
    category: "Terestrická planeta",
    tagline: "Jediné známé místo ve vesmíru, kde existuje život.",
    intro: [
      "Země leží v takové vzdálenosti od Slunce, že na jejím povrchu může být voda kapalná. Oceány pokrývají 71 % planety a spolu s atmosférou vyrovnávají teploty mezi dnem a nocí.",
      "Magnetické pole, které vzniká v roztaveném železném jádru, odklání sluneční vítr. Tam, kde částice proniknou k pólům, vidíme polární záři.",
    ],
    physical: { orbit: "365,25 dne", orbitSpeed: "29,8 km/s", distance: "149,6 milionu km", distanceAu: "1 AU", day: "23 h 56 min", tilt: 23.44, diameterKm: 12742, gravity: "9,81 m/s² (1 g)", temperature: "−89 až 57 °C, průměr 15 °C" },
    atmosphere: {
      summary: "Atmosféra je tenčí, než se zdá. Tři čtvrtiny její hmoty leží v nejspodnějších jedenácti kilometrech. Přibližte se k Zemi pod 1 000 km a vrstvy uvidíte přímo ve scéně.",
      gases: [{ name: "Dusík", pct: 78.08, color: G.N2 }, { name: "Kyslík", pct: 20.95, color: G.O2 }, { name: "Argon", pct: 0.93, color: G.Ar }, { name: "Oxid uhličitý", pct: 0.042, color: G.CO2 }],
      layers: [
        { name: "Exosféra", range: "700–10 000 km", note: "Přechod do meziplanetárního prostoru, jednotlivé atomy unikají." },
        { name: "Termosféra", range: "85–700 km", note: "Polární záře a dráha stanice ISS ve výšce kolem 408 km." },
        { name: "Mezosféra", range: "50–85 km", note: "Nejchladnější vrstva, shoří v ní většina meteorů." },
        { name: "Stratosféra", range: "12–50 km", note: "Ozonová vrstva pohlcuje ultrafialové záření, létají sem meteorologické balony." },
        { name: "Troposféra", range: "0–12 km", note: "Počasí, mraky a letecká doprava." },
      ],
    },
    features: [
      { name: "Desková tektonika", text: "Kůra je rozlámaná do desek, které se posouvají o centimetry ročně. Na jiné planetě to neznáme." },
      { name: "Mariánský příkop", text: "Nejhlubší místo oceánu, skoro 11 km pod hladinou. Mount Everest by se do něj vešel i s rezervou dvou kilometrů." },
      { name: "Světla měst", text: "Noční strana ukazuje, kde žije osm miliard lidí. Zkuste otočit Zemi za hranici dne a noci." },
    ],
    moons: { total: 1, note: "Měsíc stabilizuje sklon zemské osy a způsobuje příliv a odliv.", ids: ["moon"] },
    photos: [
      { src: img("earth1"), title: "Modrá skleněnka", text: "Celá osvětlená Země z 29 000 km: Afrika, Arabský poloostrov a Antarktida. Jedna z nejreprodukovanějších fotografií historie.", credit: "NASA / Apollo 17, 1972" },
      { src: img("earth2"), title: "Východ Země", text: "Bill Anders vyfotil Zemi nad měsíčním obzorem při prvním letu lidí k Měsíci.", credit: "NASA / Apollo 8, 1968" },
      { src: img("earth3"), title: "Polární záře z ISS", text: "Zelená záře kyslíku ve výšce kolem 100 km, nad ní slabší červená. Tenký proužek na obzoru je atmosféra.", credit: "NASA / Expedice 30" },
    ],
    demos: ["seasons", "eclipses", "greenhouse", "compare"], periodDays: 365.256, rotationDays: 0.99727,
  },

  mars: {
    category: "Terestrická planeta",
    tagline: "Rezavá pustina, kde kdysi tekly řeky.",
    intro: [
      "Červenou barvu dává Marsu oxid železitý, obyčejná rez. Vyschlá koryta, delty a jezerní usazeniny ukazují, že před více než třemi miliardami let tu tekla voda.",
      "Den je jen o 37 minut delší než pozemský a osa má podobný sklon, takže i Mars má čtyři roční období. Trvají ale skoro dvakrát déle.",
    ],
    physical: { orbit: "687 dní", orbitSpeed: "24,1 km/s", distance: "227,9 milionu km", distanceAu: "1,52 AU", day: "24 h 37 min", tilt: 25.19, diameterKm: 6779, gravity: "3,7 m/s² (0,38 g)", temperature: "−125 až 20 °C" },
    atmosphere: {
      summary: "Tlak na povrchu je asi 160krát nižší než na Zemi. I tak vítr dokáže zvednout prach do bouří, které zahalí celou planetu.",
      gases: [{ name: "Oxid uhličitý", pct: 95, color: G.CO2 }, { name: "Dusík", pct: 2.8, color: G.N2 }, { name: "Argon", pct: 2, color: G.Ar }, { name: "Kyslík a další", pct: 0.2, color: G.O2 }],
      layers: [
        { name: "Termosféra", range: "nad 100 km", note: "Odtud Mars o atmosféru postupně přichází, odnáší ji sluneční vítr." },
        { name: "Mezosféra", range: "40–100 km", note: "Tvoří se tu jemné mraky ze zmrzlého oxidu uhličitého." },
        { name: "Troposféra", range: "0–40 km", note: "Prach barví oblohu do růžova, západ Slunce je naopak modrý." },
      ],
    },
    features: [
      { name: "Olympus Mons", text: "Nejvyšší známá sopka Sluneční soustavy: 22 km na výšku a základna široká jako Polsko." },
      { name: "Valles Marineris", text: "Systém kaňonů dlouhý 4 000 km a místy 7 km hluboký. Na Zemi by sahal napříč celými Spojenými státy." },
      { name: "Polární čepičky", text: "Vodní led, který v zimě překryje vrstva suchého ledu. V létě se suchý led znovu odpaří." },
      { name: "Kráter Jezero", text: "Dno dávného jezera s deltou řeky. Vozítko Perseverance tu od roku 2021 sbírá vzorky a hledá stopy života." },
    ],
    moons: { total: 2, note: "Dva malé nepravidelné měsíce připomínající brambory.", ids: ["phobos", "deimos"] },
    photos: [
      { src: img("mars1"), title: "Valles Marineris napříč planetou", text: "Mozaika 102 snímků. Vlevo jsou jako tmavé skvrny vidět tři sopky oblasti Tharsis.", credit: "NASA / Viking 1" },
      { src: img("mars2"), title: "Perseverance a vrtulník Ingenuity", text: "Selfie složené z 62 snímků. Vlevo v pozadí stojí vrtulník, který o pár dní později poprvé vzlétl na jiné planetě.", credit: "NASA / Perseverance, 2021" },
      { src: img("mars3"), title: "Olympus Mons shora", text: "Uprostřed vrcholová kaldera o průměru asi 80 km, kolem dokola několikakilometrové útesy.", credit: "NASA / Viking 1" },
      { src: img("mars4"), title: "Curiosity v prachové bouři", text: "Selfie z června 2018. Obloha je zakalená globální bouří, která ukončila misi Opportunity.", credit: "NASA / Curiosity, 2018" },
    ],
    demos: ["greenhouse", "seasons", "compare"], periodDays: 686.98, rotationDays: 1.02596,
  },

  jupiter: {
    category: "Plynný obr",
    tagline: "Král planet, těžší než všechny ostatní dohromady.",
    intro: [
      "Jupiter má dvaapůlkrát větší hmotnost než všechny zbývající planety dohromady. Nemá pevný povrch. Při sestupu by plyn jen houstl, až by se změnil v oceán kapalného vodíku.",
      "I přes svou velikost se otočí za necelých deset hodin. Rychlá rotace roztahuje mraky do pásů a planetu viditelně zplošťuje.",
    ],
    physical: { orbit: "11,86 roku", orbitSpeed: "13,1 km/s", distance: "778,5 milionu km", distanceAu: "5,20 AU", day: "9 h 56 min", tilt: 3.13, diameterKm: 139822, gravity: "24,8 m/s² (2,5 g)", temperature: "−145 až −108 °C v oblacích" },
    atmosphere: {
      summary: "Světlé zóny tvoří stoupající plyn s ledovými krystalky amoniaku, v tmavých pásech plyn klesá a odkrývá hlubší vrstvy.",
      gases: [{ name: "Vodík", pct: 89.8, color: G.H2 }, { name: "Helium", pct: 10.2, color: G.He }, { name: "Metan", pct: 0.3, color: G.CH4 }, { name: "Amoniak", pct: 0.026, color: G.Ar }],
      layers: [
        { name: "Stratosféra", range: "50–320 km nad mraky", note: "Nad póly září trvalá polární záře, mnohem silnější než pozemská." },
        { name: "Amoniakové mraky", range: "tlak 0,7–1 bar", note: "To, co vidíme: bílé zóny a hnědé pásy." },
        { name: "Vodní mraky", range: "tlak 5–7 bar", note: "Vznikají v nich blesky silnější než na Zemi." },
        { name: "Kovový vodík", range: "hlouběji než 15 000 km", note: "Tlak mění vodík v elektricky vodivou kapalinu, která vytváří obří magnetické pole." },
      ],
    },
    features: [
      { name: "Velká rudá skvrna", text: "Vír větší než Země, pozorovaný nejméně 190 let. Vítr na okraji dosahuje 430 km/h a skvrna se pomalu zmenšuje." },
      { name: "Polární cyklony", text: "Sonda Juno objevila u pólů pravidelné mnohoúhelníky z cyklonů, každý velký jako kontinent." },
      { name: "Prachový prstenec", text: "Tenký a téměř neviditelný. Doplňuje ho prach vyražený meteoroidy z malých vnitřních měsíců." },
    ],
    moons: { total: 97, note: "Čtyři největší objevil Galileo Galilei v roce 1610. Počet malých měsíců roste s každou novou přehlídkou oblohy.", ids: ["io", "europa", "ganymede", "callisto"] },
    photos: [
      { src: img("jupiter1"), title: "Rudá skvrna při průletu Juno", text: "Barvy jsou zvýrazněné, aby vynikly víry v oblačných pásech.", credit: "NASA / Juno, 2017" },
      { src: img("jupiter2"), title: "Velká rudá skvrna zblízka", text: "Snímek z výšky zhruba 10 000 km nad oblaky. Je na něm vidět spirálové proudění uvnitř víru.", credit: "NASA / Juno, 2017" },
      { src: img("jupiter3"), title: "Jižní pól plný cyklonů", text: "Oválné útvary jsou cyklony o průměru až 1 000 km. Složeno z několika průletů.", credit: "NASA / Juno" },
      { src: img("jupiter4"), title: "Jupiter infračerveně", text: "Oranžová záře u pólů je polární záře, bílý ovál vpravo dole Velká rudá skvrna.", credit: "NASA, ESA, CSA / James Webb, 2022" },
    ],
    demos: ["storms", "rings", "compare"], periodDays: 4332.59, rotationDays: 0.41354,
  },

  saturn: {
    category: "Plynný obr",
    tagline: "Pán prstenců, lehčí než voda.",
    intro: [
      "Saturnovy prstence mají průměr přes 270 000 km, ale tloušťku většinou jen kolem deseti metrů. Tvoří je miliardy kousků ledu, od prachových zrnek po balvany velké jako dům.",
      "Saturn má nejmenší hustotu ze všech planet, nižší než voda. V dostatečně velké vaně by plaval.",
    ],
    physical: { orbit: "29,46 roku", orbitSpeed: "9,7 km/s", distance: "1 434 milionů km", distanceAu: "9,58 AU", day: "10 h 33 min", tilt: 26.73, diameterKm: 116464, gravity: "10,4 m/s² (1,07 g)", temperature: "asi −140 °C v oblacích" },
    atmosphere: {
      summary: "Pásy jsou podobné jako u Jupitera, jen je zakrývá silnější vrstva oparu. Proto působí Saturn klidněji, přestože vítr na rovníku dosahuje 1 800 km/h.",
      gases: [{ name: "Vodík", pct: 96.3, color: G.H2 }, { name: "Helium", pct: 3.25, color: G.He }, { name: "Metan", pct: 0.45, color: G.CH4 }],
      layers: [
        { name: "Horní opar", range: "nad mraky", note: "Zlatavá mlha, která stírá kontrast pásů." },
        { name: "Amoniakové mraky", range: "tlak 0,5–2 bar", note: "Viditelná vrchní vrstva oblačnosti." },
        { name: "Vodní mraky", range: "tlak 10–20 bar", note: "Zhruba jednou za 30 let z nich vyroste bouře, která obkrouží celou planetu." },
      ],
    },
    features: [
      { name: "Prstence A, B a C", text: "Nejjasnější je prstenec B. Od prstence A ho odděluje Cassiniho dělení, mezera široká 4 800 km, kterou udržuje gravitace měsíce Mimas." },
      { name: "Šestiúhelník", text: "Kolem severního pólu proudí vítr ve tvaru pravidelného šestiúhelníku. Každá strana je delší než průměr Země." },
      { name: "Mizející prstence", text: "Led z prstenců pomalu prší do atmosféry. Za několik set milionů let mohou zmizet úplně." },
    ],
    moons: { total: 274, note: "Nejvíc ze všech planet. V březnu 2025 jich najednou přibylo 128.", ids: ["enceladus", "titan"] },
    photos: [
      { src: img("saturn1"), title: "Portrét Saturnu", text: "Mozaika v přirozených barvách. Planeta vrhá stín přes prstence a prstence na planetu, stejně jako v naší scéně.", credit: "NASA / Cassini, 2004" },
      { src: img("saturn2"), title: "Den, kdy se Země usmála", text: "Cassini letěla stínem Saturnu a vyfotila prstence proti Slunci. Země je na snímku jako drobná modrá tečka.", credit: "NASA / Cassini, 2013" },
      { src: img("saturn3"), title: "Vír a prstence", text: "Severní pól s polárním vírem uvnitř šestiúhelníku.", credit: "NASA / Cassini, 2014" },
      { src: img("saturn4"), title: "Šestiúhelník v barvách", text: "Nepravé barvy rozlišují částice různých velikostí. Uprostřed oko polární bouře.", credit: "NASA / Cassini, 2013" },
    ],
    demos: ["rings", "storms", "compare"], periodDays: 10759.22, rotationDays: 0.44401,
  },

  uranus: {
    category: "Ledový obr",
    tagline: "Planeta, která se valí na boku.",
    intro: [
      "Osa Uranu je skloněná o 98°, planeta tedy při oběhu doslova leží. Každý pól má 42 let nepřetržitého dne a poté 42 let noci. Nejspíš za to může dávná srážka s tělesem velikosti Země.",
      "Pod modrozelenou atmosférou se skrývá horký a hustý „oceán“ z vody, amoniaku a metanu. Proto se Uranu a Neptunu říká ledoví obři.",
    ],
    physical: { orbit: "84 let", orbitSpeed: "6,8 km/s", distance: "2 871 milionů km", distanceAu: "19,2 AU", day: "17 h 14 min, zpětná rotace", tilt: 97.77, diameterKm: 50724, gravity: "8,7 m/s² (0,89 g)", temperature: "až −224 °C" },
    atmosphere: {
      summary: "Metan pohlcuje červené světlo a zbytek odráží, odtud azurová barva. Uran má nejnižší naměřenou teplotu ze všech planet.",
      gases: [{ name: "Vodík", pct: 82.5, color: G.H2 }, { name: "Helium", pct: 15.2, color: G.He }, { name: "Metan", pct: 2.3, color: G.CH4 }],
      layers: [
        { name: "Termosféra", range: "nad 4 000 km", note: "Nečekaně horká, kolem 500 °C. Důvod zatím neznáme." },
        { name: "Stratosféra", range: "50–4 000 km", note: "Jemný uhlovodíkový opar." },
        { name: "Troposféra", range: "pod 50 km", note: "Mraky z metanu, hlouběji zřejmě ze sirovodíku. Uran by páchl po zkažených vejcích." },
      ],
    },
    features: [
      { name: "Svislé prstence", text: "Třináct tenkých tmavých prstenců objevených v roce 1977, když planeta zakryla vzdálenou hvězdu." },
      { name: "Převrácené magnetické pole", text: "Je skloněné o 59° od osy rotace a neprochází středem planety." },
      { name: "Jediná návštěva", text: "Zblízka viděl Uran jen Voyager 2 v lednu 1986, a to několik hodin." },
    ],
    moons: { total: 29, note: "Pojmenované po postavách Shakespeara a Popea. Zatím poslední našel teleskop Jamese Webba v roce 2025.", ids: ["titania", "oberon"] },
    photos: [
      { src: img("uranus1"), title: "Hladká azurová koule", text: "Ve viditelném světle neukázal Voyager 2 téměř žádné detaily.", credit: "NASA / Voyager 2, 1986" },
      { src: img("uranus2"), title: "Uran infračerveně", text: "James Webb zachytil prstence, jasnou polární čepičku i mraky. Popisky: polar cap = polární čepička, clouds = mraky.", credit: "NASA, ESA, CSA / James Webb, 2023" },
      { src: img("uranus3"), title: "Sbohem, Uran", text: "Srpek planety při odletu sondy směrem k Neptunu.", credit: "NASA / Voyager 2, 1986" },
    ],
    demos: ["seasons", "rings", "compare"], periodDays: 30688.5, rotationDays: -0.71833,
  },

  neptune: {
    category: "Ledový obr",
    tagline: "Nejvzdálenější planeta s nejrychlejším větrem.",
    intro: [
      "Neptun byl objeven výpočtem. V roce 1846 ho astronomové našli méně než jeden stupeň od místa, které Urbain Le Verrier předpověděl z odchylek dráhy Uranu.",
      "Ze Slunce sem dopadá 900krát méně světla než na Zemi, přesto tu vanou nejrychlejší větry ve Sluneční soustavě, přes 2 000 km/h. Pohání je teplo z nitra planety.",
    ],
    physical: { orbit: "164,8 roku", orbitSpeed: "5,4 km/s", distance: "4 495 milionů km", distanceAu: "30,1 AU", day: "16 h 6 min", tilt: 28.32, diameterKm: 49244, gravity: "11,2 m/s² (1,14 g)", temperature: "asi −214 °C" },
    atmosphere: {
      summary: "Složením se podobá Uranu, ale je mnohem živější. Sytě modrou známe ze zvýrazněných snímků Voyageru. Ve skutečnosti je Neptun světlejší, jen o něco modřejší než Uran.",
      gases: [{ name: "Vodík", pct: 80, color: G.H2 }, { name: "Helium", pct: 19, color: G.He }, { name: "Metan", pct: 1.5, color: G.CH4 }],
      layers: [
        { name: "Stratosféra", range: "nad 50 km", note: "Ultrafialové světlo tu mění metan na uhlovodíkový opar." },
        { name: "Metanové mraky", range: "tlak kolem 1 bar", note: "Bílé pruhy, které vrhají stíny na hlubší vrstvy." },
        { name: "Hluboké mraky", range: "tlak nad 5 bar", note: "Amoniak, sirovodík a voda." },
      ],
    },
    features: [
      { name: "Velká tmavá skvrna", text: "Bouře velikosti Země, kterou viděl Voyager 2 v roce 1989. O pět let později ji už Hubble nenašel, jiné od té doby vznikly a zase zanikly." },
      { name: "Nedokončený oběh", text: "Od svého objevu oběhl Neptun Slunce jen jednou, první „rok“ dokončil v roce 2011." },
      { name: "Diamantový déšť", text: "Hluboko v nitru může tlak rozkládat metan a stlačovat uhlík na diamanty, které klesají k jádru." },
    ],
    moons: { total: 16, note: "Triton tvoří 99,5 % hmotnosti všech Neptunových měsíců.", ids: ["triton"] },
    photos: [
      { src: img("neptune1"), title: "Neptun a Velká tmavá skvrna", text: "Nejznámější portrét planety. Modrá barva je proti skutečnosti zvýrazněná.", credit: "NASA / Voyager 2, 1989" },
      { src: img("neptune2"), title: "Mraky, které vrhají stín", text: "Pruhy metanových mraků leží asi 50 km nad modrou vrstvou pod nimi.", credit: "NASA / Voyager 2, 1989" },
      { src: img("neptune3"), title: "Prstence po 30 letech", text: "Nejzřetelnější pohled na Neptunovy prstence od průletu Voyageru.", credit: "NASA, ESA, CSA / James Webb, 2022" },
    ],
    demos: ["storms", "rings", "compare"], periodDays: 60182, rotationDays: 0.67125,
  },

  moon: {
    category: "Měsíc Země",
    tagline: "Jediné cizí těleso, po kterém chodili lidé.",
    intro: [
      "Měsíc nejspíš vznikl z trosek po srážce mladé Země s tělesem velikosti Marsu před 4,5 miliardy let. Obíhá s vázanou rotací, takže k nám natáčí stále stejnou stranu.",
      "Tmavé skvrny jsou moře ztuhlé lávy, světlé oblasti staré vysočiny. Každý rok se od nás Měsíc vzdálí o 3,8 cm.",
    ],
    physical: { orbit: "27,3 dne", orbitSpeed: "1,02 km/s", distance: "384 400 km", day: "27,3 dne, vázaná rotace", tilt: 6.68, diameterKm: 3475, gravity: "1,62 m/s² (0,17 g)", temperature: "−173 až 127 °C" },
    distanceLabel: "Vzdálenost od Země", orbitLabel: "Oběh kolem Země",
    features: [
      { name: "Moře klidu", text: "Tady 20. července 1969 přistálo Apollo 11. Stopy astronautů tam vydrží miliony let, není vítr, který by je zahladil." },
      { name: "Kráter Tycho", text: "Mladý kráter, starý asi 108 milionů let, s paprsky viditelnými ze Země i triedrem." },
      { name: "Pánev South Pole–Aitken", text: "Na odvrácené straně, 2 500 km široká. Jeden z největších impaktů v celé soustavě." },
    ],
    photos: [
      { src: img("moon1"), title: "Měsíc v úplňku", text: "Přivrácená strana složená z dat oběžné sondy. Dole září paprsky kráteru Tycho.", credit: "NASA / Lunar Reconnaissance Orbiter" },
      { src: img("moon2"), title: "Buzz Aldrin na Měsíci", text: "V hledí se odráží lunární modul a fotograf Neil Armstrong.", credit: "NASA / Apollo 11, 1969" },
      { src: img("moon3"), title: "Otisk boty", text: "Stopa v jemném měsíčním prachu, kterou Aldrin vyfotil při zkoumání vlastností půdy.", credit: "NASA / Apollo 11, 1969" },
    ],
    demos: ["eclipses", "compare"], periodDays: 27.3217, rotationDays: 27.3217,
  },
  phobos: {
    category: "Měsíc Marsu",
    tagline: "Měsíc odsouzený k zániku.",
    intro: ["Phobos obíhá tak nízko, že Mars oběhne třikrát za den. Z povrchu by vycházel na západě. Každých sto let klesne asi o dva metry a za 50 milionů let se buď roztrhá na prstenec, nebo dopadne na planetu."],
    physical: { orbit: "7 h 39 min", orbitSpeed: "2,14 km/s", distance: "9 376 km", day: "7 h 39 min, vázaná rotace", tilt: 0, diameterKm: 22.5, gravity: "0,006 m/s²", temperature: "asi −40 °C" },
    distanceLabel: "Vzdálenost od Marsu", orbitLabel: "Oběh kolem Marsu",
    features: [{ name: "Kráter Stickney", text: "Devět kilometrů široký, skoro polovina průměru měsíce. Náraz ho málem rozbil." }, { name: "Rýhy", text: "Dlouhé rovnoběžné brázdy, zřejmě první známky toho, že měsíc trhají slapové síly." }],
    photos: [{ src: img("phobos1"), title: "Phobos v barvách", text: "Vpravo kráter Stickney s namodralým materiálem na okraji.", credit: "NASA / Mars Reconnaissance Orbiter, 2008" }],
    demos: ["rings", "compare"], periodDays: 0.31891, rotationDays: 0.31891,
  },
  deimos: {
    category: "Měsíc Marsu",
    tagline: "Nejmenší z dvojice, hladký pod vrstvou prachu.",
    intro: ["Deimos měří jen asi 12 km a z povrchu Marsu by vypadal jako jasná hvězda. Krátery na něm zakrývá až sto metrů silná vrstva prachu, proto vypadá hladší než Phobos."],
    physical: { orbit: "30 h 18 min", orbitSpeed: "1,35 km/s", distance: "23 463 km", day: "30 h 18 min, vázaná rotace", tilt: 0, diameterKm: 12.4, gravity: "0,003 m/s²", temperature: "asi −40 °C" },
    distanceLabel: "Vzdálenost od Marsu", orbitLabel: "Oběh kolem Marsu",
    features: [{ name: "Slabá gravitace", text: "Úniková rychlost je jen kolem 20 km/h. Rychlejším rozběhem byste odletěli do vesmíru." }],
    photos: [{ src: img("deimos1"), title: "Dva pohledy na Deimos", text: "Načervenalý povrch se světlejšími místy kolem okrajů kráterů.", credit: "NASA / Mars Reconnaissance Orbiter, 2009" }],
    demos: ["compare"], periodDays: 1.26244, rotationDays: 1.26244,
  },
  io: {
    category: "Měsíc Jupitera",
    tagline: "Sopečně nejaktivnější těleso Sluneční soustavy.",
    intro: ["Jupiterova gravitace a tahání sousedních měsíců Io neustále hnětou a zahřívají jeho nitro. Výsledkem je přes 400 činných sopek, které chrlí síru stovky kilometrů vysoko. Povrch se obnovuje tak rychle, že na něm není jediný impaktní kráter."],
    physical: { orbit: "1,77 dne", orbitSpeed: "17,3 km/s", distance: "421 700 km", day: "1,77 dne, vázaná rotace", tilt: 0, diameterKm: 3643, gravity: "1,8 m/s² (0,18 g)", temperature: "−130 °C, láva až 1 600 °C" },
    distanceLabel: "Vzdálenost od Jupitera", orbitLabel: "Oběh kolem Jupitera",
    features: [{ name: "Loki Patera", text: "Lávové jezero o průměru 200 km, nejsilnější sopečný zdroj tepla na Io." }, { name: "Pele", text: "Sopka obklopená červeným prstencem sloučenin síry o průměru přes 1 000 km." }],
    photos: [{ src: img("io1"), title: "Io v plné parádě", text: "Žlutou, bílou a oranžovou barvu dává síra a její sloučeniny, tmavá místa jsou sopečné jícny.", credit: "NASA / Galileo, 1999" }],
    demos: ["rings", "compare"], periodDays: 1.769, rotationDays: 1.769,
  },
  europa: {
    category: "Měsíc Jupitera",
    tagline: "Pod ledem oceán, možná i život.",
    intro: ["Pod ledovou krustou Europy leží slaný oceán, který má zřejmě dvakrát víc vody než všechny oceány Země. Slapové síly ho udržují tekutý. Proto patří k nejnadějnějším místům pro hledání života."],
    physical: { orbit: "3,55 dne", orbitSpeed: "13,7 km/s", distance: "671 100 km", day: "3,55 dne, vázaná rotace", tilt: 0.1, diameterKm: 3122, gravity: "1,3 m/s² (0,13 g)", temperature: "−160 až −220 °C" },
    distanceLabel: "Vzdálenost od Jupitera", orbitLabel: "Oběh kolem Jupitera",
    features: [{ name: "Linie", text: "Hnědé praskliny dlouhé tisíce kilometrů. Barvu jim dávají soli a sloučeniny síry." }, { name: "Europa Clipper", text: "Sonda NASA odstartovala v říjnu 2024 a k Jupiteru dorazí v roce 2030." }],
    photos: [{ src: img("europa1"), title: "Europa dvakrát", text: "Vlevo přibližně přirozené barvy, vpravo zvýrazněné. Hnědé oblasti obsahují horninový materiál a soli.", credit: "NASA / Galileo, 1996" }],
    demos: ["rings", "compare"], periodDays: 3.551, rotationDays: 3.551,
  },
  ganymede: {
    category: "Měsíc Jupitera",
    tagline: "Největší měsíc Sluneční soustavy.",
    intro: ["Ganymedes je větší než planeta Merkur. Jako jediný měsíc má vlastní magnetické pole a kolem pólů slabou polární záři. Podle jejího kolísání Hubble zjistil, že pod ledem je oceán."],
    physical: { orbit: "7,15 dne", orbitSpeed: "10,9 km/s", distance: "1 070 400 km", day: "7,15 dne, vázaná rotace", tilt: 0.2, diameterKm: 5268, gravity: "1,43 m/s² (0,15 g)", temperature: "−203 až −121 °C" },
    distanceLabel: "Vzdálenost od Jupitera", orbitLabel: "Oběh kolem Jupitera",
    features: [{ name: "Dva druhy krajiny", text: "Tmavé oblasti jsou staré čtyři miliardy let, světlé rýhované pruhy mladší." }, { name: "Sonda JUICE", text: "Evropská sonda má od roku 2034 obíhat Ganymedes. Poprvé bude stroj kroužit kolem jiného měsíce než našeho." }],
    photos: [{ src: img("ganymede1"), title: "Ganymedes", text: "Světlé tečky jsou mladé krátery, které odkryly čistý led.", credit: "NASA / Galileo, 1996" }],
    demos: ["compare", "rings"], periodDays: 7.155, rotationDays: 7.155,
  },
  callisto: {
    category: "Měsíc Jupitera",
    tagline: "Nejhustěji rozbitý povrch, jaký známe.",
    intro: ["Callisto se za čtyři miliardy let téměř nezměnila. Na jejím povrchu nenajdeme sopky ani pohoří, jen kráter vedle kráteru. Protože leží mimo nejsilnější radiační pásy Jupitera, uvažuje se o ní jako o místě pro budoucí základnu."],
    physical: { orbit: "16,7 dne", orbitSpeed: "8,2 km/s", distance: "1 882 700 km", day: "16,7 dne, vázaná rotace", tilt: 0, diameterKm: 4821, gravity: "1,24 m/s² (0,13 g)", temperature: "−193 až −108 °C" },
    distanceLabel: "Vzdálenost od Jupitera", orbitLabel: "Oběh kolem Jupitera",
    features: [{ name: "Valhalla", text: "Impaktní pánev se soustřednými kruhy o celkovém průměru 3 800 km." }],
    photos: [{ src: img("callisto1"), title: "Callisto", text: "Jasné body jsou čerstvý led odkrytý nárazy, tmavý povrch pokrývá prach.", credit: "NASA / Galileo, 2001" }],
    demos: ["compare"], periodDays: 16.689, rotationDays: 16.689,
  },
  enceladus: {
    category: "Měsíc Saturnu",
    tagline: "Malý měsíc, který tryská vodu do vesmíru.",
    intro: ["Enceladus odráží téměř všechno světlo, protože ho stále zasněžuje čerstvý led. U jižního pólu z prasklin tryskají gejzíry z podledového oceánu. Sonda Cassini v nich našla soli, organické látky a fosfor."],
    physical: { orbit: "1,37 dne", orbitSpeed: "12,6 km/s", distance: "238 000 km", day: "1,37 dne, vázaná rotace", tilt: 0, diameterKm: 504, gravity: "0,11 m/s² (0,01 g)", temperature: "asi −200 °C" },
    distanceLabel: "Vzdálenost od Saturnu", orbitLabel: "Oběh kolem Saturnu",
    features: [{ name: "Tygří pruhy", text: "Čtyři rovnoběžné trhliny u jižního pólu, dlouhé asi 130 km. Jsou teplejší než okolí a právě z nich tryská voda." }, { name: "Prstenec E", text: "Led z gejzírů uniká z měsíce a tvoří celý jeden Saturnův prstenec." }],
    photos: [{ src: img("enceladus1"), title: "Gejzíry u jižního pólu", text: "Výtrysky ledových krystalků v protisvětle.", credit: "NASA / Cassini, 2009" }],
    demos: ["rings", "compare"], periodDays: 1.37, rotationDays: 1.37,
  },
  titan: {
    category: "Měsíc Saturnu",
    tagline: "Měsíc s hustou atmosférou, řekami a jezery.",
    intro: ["Titan je jediný měsíc s hustou atmosférou a jediné místo mimo Zemi, kde na povrchu stojí kapalina. Místo vody tu ale prší kapalný metan, plní řeky a u pólů tvoří jezera velká jako Kaspické moře."],
    physical: { orbit: "15,9 dne", orbitSpeed: "5,6 km/s", distance: "1 221 900 km", day: "15,9 dne, vázaná rotace", tilt: 0.3, diameterKm: 5149, gravity: "1,35 m/s² (0,14 g)", temperature: "−179 °C" },
    distanceLabel: "Vzdálenost od Saturnu", orbitLabel: "Oběh kolem Saturnu",
    atmosphere: {
      summary: "Tlak na povrchu je o polovinu vyšší než na Zemi. Díky husté atmosféře a slabé gravitaci by člověk s připevněnými křídly dokázal létat.",
      gases: [{ name: "Dusík", pct: 94.2, color: G.N2 }, { name: "Metan", pct: 5.65, color: G.CH4 }, { name: "Vodík", pct: 0.1, color: G.H2 }],
      layers: [{ name: "Oranžový opar", range: "asi 100–500 km", note: "Uhlovodíkový smog, který vzniká působením slunečního světla na metan." }, { name: "Troposféra", range: "0–42 km", note: "Metanové mraky a déšť s kapkami padajícími rychlostí chůze." }],
    },
    features: [{ name: "Kraken Mare", text: "Největší metanové moře, větší než Kaspické." }, { name: "Huygens a Dragonfly", text: "V lednu 2005 tu přistál evropský modul Huygens. Koncem dvacátých let má odstartovat létající sonda Dragonfly." }],
    photos: [
      { src: img("titan1"), title: "Srpek v oparu", text: "Oranžový smog a nad ním oddělená modrofialová vrstva.", credit: "NASA / Cassini" },
      { src: img("titan2"), title: "Povrch skrz mlhu", text: "Infračervený pohled, který oparem pronikne. Tmavé pásy jsou písečné duny z organických zrn.", credit: "NASA / Cassini, 2015" },
    ],
    demos: ["greenhouse", "compare"], periodDays: 15.945, rotationDays: 15.945,
  },
  titania: {
    category: "Měsíc Uranu",
    tagline: "Největší měsíc Uranu, rozbrázděný kaňony.",
    intro: ["Titania je napůl led a napůl hornina. Když její nitro mrzlo, zvětšovalo objem a kůra popraskala do kaňonů dlouhých až 1 500 km."],
    physical: { orbit: "8,71 dne", orbitSpeed: "3,6 km/s", distance: "435 900 km", day: "8,71 dne, vázaná rotace", tilt: 0.3, diameterKm: 1577, gravity: "0,37 m/s² (0,04 g)", temperature: "asi −203 °C" },
    distanceLabel: "Vzdálenost od Uranu", orbitLabel: "Oběh kolem Uranu",
    features: [{ name: "Messina Chasmata", text: "Soustava kaňonů, která se táhne od rovníku téměř k jižnímu pólu." }],
    photos: [{ src: img("titania1"), title: "Jediné setkání", text: "Vpravo na rozhraní světla a stínu je vidět systém kaňonů. Polovinu měsíce dosud nikdo neviděl.", credit: "NASA / Voyager 2, 1986" }],
    demos: ["compare", "seasons"], periodDays: 8.706, rotationDays: 8.706,
  },
  oberon: {
    category: "Měsíc Uranu",
    tagline: "Nejvzdálenější z velkých měsíců Uranu.",
    intro: ["Oberon je starý, tmavě načervenalý a posetý krátery. Na dně některých leží tmavý materiál, který mohl vytéct z nitra po nárazu."],
    physical: { orbit: "13,46 dne", orbitSpeed: "3,2 km/s", distance: "583 500 km", day: "13,46 dne, vázaná rotace", tilt: 0.1, diameterKm: 1523, gravity: "0,35 m/s² (0,04 g)", temperature: "asi −200 °C" },
    distanceLabel: "Vzdálenost od Uranu", orbitLabel: "Oběh kolem Uranu",
    features: [{ name: "Hora na okraji", text: "Na snímcích Voyageru vyčnívá nad obzor hora vysoká zhruba 11 km." }],
    photos: [{ src: img("oberon1"), title: "Oberon z dálky", text: "Nejlepší barevný snímek, jaký máme. Světlé skvrny jsou paprsky kolem kráterů.", credit: "NASA / Voyager 2, 1986" }],
    demos: ["compare", "seasons"], periodDays: 13.463, rotationDays: 13.463,
  },
  triton: {
    category: "Měsíc Neptunu",
    tagline: "Zajatec, který obíhá pozpátku.",
    intro: ["Triton jako jediný velký měsíc obíhá proti směru rotace své planety. Neptun ho nejspíš zachytil z Kuiperova pásu. Dráha se pomalu zkracuje a za několik miliard let ho gravitace roztrhá."],
    physical: { orbit: "5,88 dne, retrográdně", orbitSpeed: "4,4 km/s", distance: "354 800 km", day: "5,88 dne, vázaná rotace", tilt: 0, diameterKm: 2707, gravity: "0,78 m/s² (0,08 g)", temperature: "−235 °C" },
    distanceLabel: "Vzdálenost od Neptunu", orbitLabel: "Oběh kolem Neptunu",
    features: [{ name: "Dusíkové gejzíry", text: "Voyager 2 zachytil tmavé sloupce plynu stoupající do výšky 8 km." }, { name: "Melounový terén", text: "Zvrásněná krajina, která připomíná slupku cukrového melounu. Jinde ji neznáme." }],
    photos: [{ src: img("triton1"), title: "Globální mozaika Tritonu", text: "Dole růžová jižní čepička ze zmrzlého dusíku a metanu, tmavé šmouhy jsou stopy po gejzírech.", credit: "NASA / Voyager 2, 1989" }],
    demos: ["rings", "compare"], periodDays: -5.877, rotationDays: -5.877,
  },
};

export const DEMOS: Record<DemoId, { title: string; lead: string }> = {
  seasons: { title: "Roční období a sklon osy", lead: "Posouvejte planetu po dráze a sledujte, která polokoule dostává víc světla." },
  eclipses: { title: "Zatmění a fáze Měsíce", lead: "Táhněte Měsícem kolem Země. Fáze i zatmění závisí jen na jeho poloze." },
  greenhouse: { title: "Skleníkový efekt", lead: "Sluneční světlo projde dovnitř, teplo už ven tak snadno ne." },
  storms: { title: "Bouře a tryskové proudění", lead: "Sousední pásy proudí proti sobě a roztáčejí mezi sebou víry." },
  rings: { title: "Prstence a slapové síly", lead: "Přibližujte měsíc k planetě a uvidíte, co s ním udělá gravitace." },
  compare: { title: "Porovnání velikostí", lead: "Postavte dvě tělesa vedle sebe ve skutečném poměru." },
};

/** Zdroje obrazových podkladů. */
export const TEXTURE_CREDIT = "Mapy povrchů: Solar System Scope (CC BY 4.0), NASA/JPL, USGS. Fotografie: NASA, ESA, CSA. Mapy měsíců Europa, Ganymedes, Callisto, Titan, Titania, Oberon, Phobos a Deimos jsou ilustrativní.";
