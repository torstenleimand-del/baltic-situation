# Østersøen og Bornholm – situationsbillede

Et kort over Østersøen, der viser, hvor der er sket noget de seneste 24 timer. Det er koblet til scenarierne A–F og indikatorerne fra rapporten "Operationsscenarier for Østersøen og Bornholm 2027".

## Sådan virker det
- `.github/workflows/update.yml` kører hvert 30. minut. Workflowet starter `scripts/fetch.mjs`, som henter nyheder og skriver `data/events.json`.
- Nyhederne kommer fra Google News RSS-søgninger, GDELT og RSS fra DR, TV2 Bornholm, ERR, LRT og SVT.
- Artiklerne sorteres med søgeord i `scripts/config.mjs` efter område på kortet og indikator, og indikatoren giver scenarierne.
- `index.html` henter `data/events.json` hvert 5. minut. Siden ligger på GitHub Pages.

## Ret kilder og søgeord
Alt ligger i `scripts/config.mjs`:
- Tilføj en søgning i `GN_QUERIES`.
- Tilføj et RSS-feed i `RSS`.
- Juster de regulære udtryk i `ZONES` og `INDICATORS`.

## Bekræftede hændelser
Læg dem i `data/manual.json` som en liste af objekter med `ts, titel, resume, kilde, url, zone, scen, ind`. De markeres som bekræftede og slettes ikke automatisk. Automatiske hændelser slettes efter 14 dage.

## Kør lokalt
    node scripts/fetch.mjs
    python3 -m http.server

Bemærk: Googles RSS-vilkår tillader personlig, ikke-kommerciel brug. Sæt `GOOGLE_NEWS = false` i `config.mjs` for at slå kilden fra.
