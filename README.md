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

## Ekstern udløser (cron-job.org)
GitHubs egne faste tider er upålidelige, så cron-job.org starter hentningen hver halve time.
Nøglen (fine-grained token) må kun have adgang til dette repository med **Actions: Read and write**. Den skrives aldrig ind her.

| Felt | Værdi |
|---|---|
| URL | `https://api.github.com/repos/torstenleimand-del/baltic-situation/actions/workflows/update.yml/dispatches` |
| Tidsplan (custom crontab) | `7,37 * * * *` |
| Request method | `POST` |
| Header `Authorization` | `Bearer <nøgle>` |
| Header `Accept` | `application/vnd.github+json` |
| Header `X-GitHub-Api-Version` | `2022-11-28` |
| Header `Content-Type` | `application/json` |
| Request body | `{"ref":"main"}` |

Svar **204** betyder, at det virker. 401 = forkert nøgle, 403 = mangler Actions-rettighed, 404 = forkert URL eller repository, 422 = forkert body.

## Skyggeflåden (AIS)
`scripts/ais.mjs` henter skibspositioner og krydstjekker dem mod OpenSanctions' maritime liste (sanktionerede og mistænkte skyggeflåde-skibe, opdateres dagligt, CC BY-NC 4.0).
Uden nøgle bruges Digitraffic (Finland), der dækker den nordlige Østersø og Den Finske Bugt.
Danske farvande inkl. Bornholm: Søfartsstyrelsens AIS-døgnfiler (aisdata.ais.dk, gratis, ca. 3 døgn forsinket) hentes automatisk én gang i døgnet af `scripts/dma.mjs`. (aisstream.io lukkede 31.12.2026 og bruges ikke.)
