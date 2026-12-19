# Live-redesign af situationsbilledet (kort design)

**Formål:** Siden skal fungere som et live-situationsbillede. Brugeren skal hurtigt kunne se, hvor der er uro i Østersøen, og om billedet har ændret sig siden sidst. Rapporten bruges kun som ramme for scenarier og indikatorer. Siden bruges primært fra iPhone.

**Mål**
- En LIVE-header med tid siden seneste opdatering, antal hændelser i dag og ændringen i forhold til i går.
- Et kort i fuld bredde med en talboble pr. område: rød for 24 timer, blå for 7 døgn. Rusland og Belarus er skraveret. Tryk på en boble filtrerer nyheder.
- En aktivitetsstribe med søjler pr. time for de seneste 48 timer.
- En nyhedsstrøm, hvor overskriften linker til artiklen. Hændelser siden sidste besøg markeres "NY" (gemt i localStorage). Der kan filtreres på område og scenarie.
- En kompakt scenarieblok "Hvad peger nyhederne mod" med rapportens procent i lille grå tekst.
- 12 indikatorfelter med statuslys.

**Ikke med:** Tidslinjen for 2027 og lange forklaringer fra rapporten.
**Anti-mål:** Siden må ikke selv ændre rapportens sandsynligheder. Siden må ikke kræve login eller koste penge.

**Tilgange**
1. Ny `index.html` med samme datamodel (valgt). Det kræver ingen ændring i fetch-scriptet.
2. Et framework som React eller Leaflet. Fravalgt, fordi det giver tungere kode og kortfliser uden gevinst.

**Bygherrens valg:** Søkort-paletten bevares, og fonten er Hanken Grotesk med tal i fast bredde. Siden henter data hvert 5. minut, og den relative tid opdateres hvert 30. sekund.
