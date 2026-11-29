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

## Loading e ingresso (29/11/2026) — QA

Deploy `6b0c6e47f79f452c87afd679` (ready) · https://caffemoreno-coffee-concept.netlify.app

`scripts/test.mjs` (la durata del loading e il CLS misurato fino a fine ingresso sono nella riga):
```
locale  PASS  desktop: … loading 3.0s · CLS 0.0063 | mobile: … loading 2.9s · CLS 0.0017
remoto  PASS  desktop: … loading 3.0s · CLS 0.0054 | mobile: … loading 3.2s · CLS 0.0023   (5 esecuzioni consecutive: loading 2,9–3,4 s, CLS 0,004–0,0137, tutte PASS)
```
`intro-shots.mjs` (fasi dall'inizio della navigazione): locale desktop `reveal@2.22s · done@2.92s`; mobile `reveal@2.24s · done@2.94s`; remoto `reveal@2.29s · done@3.00s`.
Rete lenta (`--throttle`, 1,6 Mbit/s, 150 ms): l'overlay è già nell'HTML, il JS arriva dopo ~5,9 s, poi il kit entra al massimo (7 s): `reveal@7.88s · done@8.70s` (mobile `8.66s`).
Prima dell'hydration la tazza sale piano da sola (CSS, fino al 18 %): verificato campionando `--pc` (monotono 0 → 0,177 in 6,5 s). Nota: nei fogli `--throttle` alcuni scatti mostrano 0 %
(artefatto dello screenshot sotto throttling: il campionamento in pagina è monotono).

Lighthouse remoto (`lh.mjs --remote`): mobile perf 85 · a11y 100 · BP 100 · **LCP 0,94 s · CLS 0,005** · TBT 446 ms; desktop perf 97 · a11y 100 · LCP 0,29 s · CLS 0,006 · TBT 0.
Serie mobile remote: TBT 387–588 ms, perf 82–88 (macchina condivisa; prima del loading 237–385 ms): il TBT di laboratorio resta sopra la soglia storica di 200 ms, ma l'INP è nei limiti.
**INP stimato (`inp.mjs`, CPU 4×): 88 ms** (2ª peggiore 80 ms; una run intermedia 128 ms). **a11y (`a11y.mjs`, axe WCAG 2.2 AA): 0 violazioni**, Tab su 65 elementi.

Come ho verificato mobile e rete lenta: `intro-shots.mjs --mobile` (390×844 touch, fogli di contatto letti a vista) e `--throttle` / `--mobile --throttle`; `test.mjs` esegue già desktop e mobile.

Problemi trovati e corretti durante l'iterazione:
- riempimento sfasato rispetto alle maiuscole (riquadro con `line-height` .8 più basso del glifo) → riquadro `line-height: 1` e limiti basso/alto calibrati sul glifo;
- contatore sovrapposto alla parola ruotata su mobile → colonna spostata a destra (71 %) e contatore ridotto (21 vw);
- tempo morto tra 100 % e lama → colpo 0,28 s, lama dopo 0,3 s con `power2.inOut`;
- **loading remoto di 5–7 s**: il kit attende i primi fotogrammi della sequenza (8,7 MB) che da rete reale arrivavano dopo 4–5 s → `sequence: false` nelle opzioni del loader (si attendono font e poster; la sequenza continua a caricarsi dietro l'ingresso): loading 3,0 s;
- **CLS 0,24 intermittente (solo remoto)**: quando Anton arrivava dopo il primo paint, la parola gigante del loading e le lettere del titolo hero cambiavano larghezza. Riprodotto in locale ritardando il woff2 di 1,5 s (CLS 0,17). Rimedio: Anton con `display: 'block'` (niente fallback visibile) e riquadro fisso per ogni lettera del titolo (`width` in em misurata): con font ritardato CLS 0,0016 desktop / 0,0005 mobile;
- `<noscript>` come primo figlio del `<body>` (non in un `<head>` del layout: l'hydration si romperebbe con il commento iniettato da Netlify); nessun `pageerror` nei test remoti.

Verificato anche: nessuna proprietà di layout animata (solo `clip-path`, `transform`, `opacity`, colore); scroll bloccato e resto `inert` durante il loading e ripristinati a `done`; la zona in basso a destra
(badge Netlify 205×68) resta libera nel loading (desktop e mobile) e la pillola entra restando ancorata a sinistra; ScrollTrigger/pin/sequenza della hero invariati (59 trigger desktop, 58 mobile, i fotogrammi cambiano con lo scroll).

Non verificato: fps su dispositivi fisici e Safari iOS (solo Chromium headless); `@property` (creep pre-hydration) non supportato da browser molto vecchi: lì il contatore resta a 0 finché parte il JS (degrada senza errori);
lettura con screen reader reali (il testo di stato `[data-pre-status]` è nel DOM: «Caricamento 25 %…», «Caricamento completato»).
