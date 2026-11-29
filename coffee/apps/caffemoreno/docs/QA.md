# Caffè Moreno · Napoli Energy — QA (29/11/2026)

URL pubblico: **https://caffemoreno-coffee-concept.netlify.app** (deploy `6b0c190146889cff555bc018`, stato "ready").

## Test automatici (`scripts/test.mjs`, desktop 1440×900 + mobile 390×844 touch)

Locale (build di produzione `apps/caffemoreno/out`):
```
PASS  caffemoreno  http://127.0.0.1:35839/
   desktop: sezioni 9 · trigger 59 · seq [{"state":"complete","frame":0,"variant":"desktop"}] · stati frame 3 · link 45
   mobile: sezioni 9 · trigger 58 · seq [{"state":"complete","frame":0,"variant":"mobile"}] · stati frame 3 · link 45
1/1 PASS
```
Remoto (Netlify):
```
PASS  caffemoreno  https://caffemoreno-coffee-concept.netlify.app
   desktop: sezioni 9 · trigger 59 · seq [{"state":"complete","frame":0,"variant":"desktop"}] · stati frame 3 · link 45
   mobile: sezioni 9 · trigger 58 · seq [{"state":"complete","frame":0,"variant":"mobile"}] · stati frame 3 · link 45
1/1 PASS
```
Incluso il controllo "overlap badge Netlify": la pill è ancorata a sinistra (desktop, larghezza ≤ 100vw − 236 px) e a 84 px dal fondo su mobile; nessun header fisso trasparente.

## Lighthouse (`scripts/lh.mjs`, build di produzione)

| Run | Form | Perf | A11y | BP | LCP | CLS | TBT |
|---|---|---|---|---|---|---|---|
| locale | mobile | 98 | 100 | 100 | 1,35 s | 0 | 134 ms |
| locale | mobile | 98 | 100 | 100 | 1,35 s | 0 | 135 ms |
| locale | mobile | 86 | 100 | 100 | 1,35 s | 0 | 495 ms (macchina condivisa sotto carico) |
| locale | desktop | 100 | 100 | 100 | 0,29 s | 0 | 13 ms |
| remoto | mobile | 91 | 100 | 100 | 0,99 s | 0,003 | 385 ms |
| remoto | mobile | 96 | 100 | 100 | 1,03 s | 0,003 | 237 ms |
| remoto | mobile | 94 | 100 | 100 | 0,95 s | 0,003 | 273 ms |
| remoto | desktop | 100 | 100 | 100 | 0,39 s | 0,001 | 0 ms |

SEO 63 ovunque: atteso (meta robots noindex del concept).

Obiettivi: LCP ≤ 2,5 s ✔ · CLS ≤ 0,1 ✔ · Accessibility ≥ 95 ✔ (100) · **TBT ≤ 200 ms: ✔ in locale (mediana 135 ms), ✘ in remoto (237–400 ms)**.
Analisi (trace Chrome con CPU 4×): il primo layout del documento (≈ 280 ms simulati, prima di qualsiasi JS, font e testo display),
l'hydration React (≈ 170 ms) e lo script HUD iniettato da Netlify; la regia GSAP è già spezzata in task brevi (setup rinviato e a blocchi,
nessun layout forzato nei loop rAF: larghezze dei marquee in cache con ResizeObserver). La varianza tra run (135↔495 ms sulla stessa build)
dipende dal carico della macchina condivisa da 10 siti.

Interventi fatti durante il QA: contrasto (rimosso fade parziale sulle metà B2C/B2B, lama rossa hero nascosta finché non anima),
`button-name` del Menu, `role="group"` sulla griglia capacità; TBT 580 → ~135 ms locale (setup in task separati, cache delle misure, skew solo su variazione).

## Revisione visiva (screenshot `--shots`, 10/50/90% di ogni sezione, desktop e mobile)

Problemi trovati e corretti:
- contatori invisibili (selettore `.stat span` applicato al numero) → `.stat > span`;
- finale: marquee sovrapposti al titolo → layout a pila con marquee inclinati sopra/sotto;
- packshot del catalogo tagliati dall'altezza della card → immagine assoluta `object-fit: contain`;
- hero: tick su mobile simili a un hamburger → barra orizzontale a 6 segmenti; packshot finale su mobile coperto dal testo → ridimensionato;
- lama rossa della hero che tagliava la latta CGI a metà transizione → ritmo dim → lama → packshot;
- aside "Processo" troppo alto per lo sticky (titolo tagliato) → titolo e immagine ridotti; etichette CGI tagliate dai clip-path → riposizionate;
- reduced-motion: titolo poco leggibile sul Vesuvio → fotogramma fisso = goccia.

Verificato anche: menu a tutto schermo (focus trap, Esc), drag del catalogo con mouse, chip "vai alla linea", scroll-snap touch su mobile,
prefers-reduced-motion (nessun pin, contenuti leggibili), badge Netlify libero.

## Non verificato

- fps reali su dispositivi fisici (iPhone/Android di fascia bassa) e Safari iOS (solo Chromium headless);
- INP reale (solo TBT di laboratorio); lettura con screen reader reali (solo audit axe/Lighthouse);
- peso iniziale: Lighthouse conta ~6,8 MB (mobile) perché la sequenza (6,4 MB mobile / 8,7 MB desktop) si carica progressivamente subito dopo il poster.

## Autovalutazione (1–10)

| Criterio | Voto | Note |
|---|---|---|
| Originalità | 9 | pill-ticker cinetico, tipografia che si deforma con la velocità, wipe con lettere che esplodono, blocchi che si urtano |
| Qualità cinematografica | 9 | 15 s MAGI-2 continui, 6 beat leggibili, giunte invisibili, sequenza verticale nativa |
| Impatto visivo | 9 | buio + rosso MORENO a piena saturazione, contrasti forti |
| Fedeltà al brand | 9 | logo e packshot ufficiali, palette dal pack, latta CGI fedele + compositing del packshot reale |
| Storytelling | 9 | goccia → Vesuvio → latta → Napoli → storia → tostatura → catalogo → cultura → acquisto |
| Animazioni | 9 | scrub/pin, wipe clip-path, skew da velocità, drag; reduced-motion gestito |
| Design | 9 | sistema coerente di tagli diagonali e split-screen, gerarchie nette |
| Esperienza mobile | 9 | sequenza 9:16, carosello touch, pill come controllo principale |
| Prestazioni | 8 | LCP/CLS ottimi, a11y 100; TBT mobile remoto sopra soglia |
| Completezza commerciale | 9 | 18 prodotti reali con link allo shop, B2B con contatti/catalogo PDF, export |
