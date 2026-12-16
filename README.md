# Sluneční soustava ve 3D

Interaktivní planetárium v češtině: planety obíhají podle skutečných drah (Keplerovy elementy JPL), Země, Měsíc a ostatní tělesa jsou natočené podle os IAU, takže den a noc, roční období i fáze Měsíce odpovídají zvolenému datu.

```bash
npm install
npm run dev        # http://localhost:3000
npm run build && npm start
```

## Ovládání

- **Levé tlačítko / prst**: otáčení kamery. Planetu vybere jen čisté kliknutí (posun < 5 px, stisk < 0,45 s).
- **Kolečko / dva prsty**: přiblížení. Zoom je úměrný výšce nad povrchem, k Zemi se dá sestoupit až na 1,6 km.
- **Pravé tlačítko nebo Shift + tažení**: posun pohledu v celé soustavě, u tělesa rozhlížení.
- **Esc** zpět na celou soustavu, **mezerník** pauza.

## Měřítko

Ve skutečném poměru by planety nebyly vidět, proto jsou vzdálenosti zkrácené. Přepínač „Skutečné velikosti“ zachová skutečný poměr velikostí planet a Slunce. Dráhy měsíců jsou zkrácené také, zatmění se proto počítají ze skutečné polohy Měsíce.

## Struktura

- `src/lib/astro.ts`: dráhy, orientace os, poloha Měsíce
- `src/lib/sim.ts`: stav simulace aktualizovaný každý snímek mimo React (letadlo, ISS)
- `src/lib/shaders.ts`: GLSL pro povrchy, mraky, atmosférický rozptyl, prstence, Slunce
- `src/components/canvas/*`: 3D scéna (`SolarSystemScene`, `Planet`, `Sun`, `CameraController`, `EarthAtmosphereLayer`, …)
- `src/components/ui/*`: rozhraní, encyklopedie a interaktivní ukázky
- `src/data/solarSystemData.ts`: texty encyklopedie, fotografie a ukázky

## Zdroje

- Mapy planet, Měsíce, Slunce a Mléčné dráhy: [Solar System Scope](https://www.solarsystemscope.com/textures/) (CC BY 4.0)
- Normálová a odrazová mapa Země: příklady three.js
- Io (Galileo + Voyager, USGS), Triton a Enceladus (NASA/JPL, Paul Schenk): volné dílo. Mapy Europy, Ganymeda, Callisto, Titanu, Titanie, Oberonu, Phobosu a Deimosu jsou procedurálně generované ilustrace.
- Hvězdy: katalog d3-celestial (5 044 hvězd do 6. magnitudy, BSD)
- Fotografie: NASA Image and Video Library, NASA/ESA/CSA (James Webb), Wikimedia Commons (volné dílo)
