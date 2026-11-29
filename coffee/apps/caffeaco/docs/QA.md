# Caffè ACO — The Coffee Voyage · QA (FASE 8–9)

URL pubblico: https://caffeaco-coffee-concept.netlify.app (deploy `6b0c1a2ee2d8d9ee8831fa9d`, 29/11/2026).
Build: `next build` (Next 16.4.6, Turbopack, export statico) senza errori né warning TypeScript.

## Test automatici (`scripts/test.mjs`, Playwright, desktop 1440×900 e mobile 390×844 touch)
Locale (`--only=caffeaco --shots`, ultima build):
```
PASS  caffeaco  http://127.0.0.1:44321/
   desktop: sezioni 7 · trigger 15 · seq [{"state":"complete","frame":0,"variant":"desktop"}] · stati frame 3 · link 37
   mobile: sezioni 7 · trigger 15 · seq [{"state":"complete","frame":0,"variant":"mobile"}] · stati frame 3 · link 37
1/1 PASS
```
Remoto (`--remote --shots`, dopo il deploy finale, include il controllo "overlap badge Netlify"):
```
PASS  caffeaco  https://caffeaco-coffee-concept.netlify.app
   desktop: sezioni 7 · trigger 15 · seq [{"state":"complete","frame":0,"variant":"desktop"}] · stati frame 3 · link 37
   mobile: sezioni 7 · trigger 15 · seq [{"state":"ready","frame":0,"variant":"mobile"}] · stati frame 3 · link 37
1/1 PASS
```
Verifica manuale extra: `prefers-reduced-motion: reduce` (desktop e mobile) senza errori JS, nessun pin, tappe statiche leggibili,
rotta già disegnata (screenshot rivisti).

## Lighthouse 13.6 (`scripts/lh.mjs`, build di produzione)
| Run | Form | Perf | A11y | BP | LCP | CLS | TBT | FCP |
|---|---|---|---|---|---|---|---|---|
| locale (finale) | mobile | 93 | 100 | 100 | 1,2 s | 0 | 263 ms | 1,2 s |
| locale (finale) | desktop | 100 | 100 | 100 | 0,29 s | 0 | 15 ms | 0,29 s |
| remoto #1 | mobile | 93 | 100 | 100 | 0,95 s | 0,003 | 309 ms | 0,95 s |
| remoto #1 | desktop | 100 | 100 | 100 | 0,33 s | 0,001 | 14 ms | 0,33 s |
| remoto #2 | mobile | 84 | 100 | 100 | 0,93 s | 0,003 | 565 ms | 0,93 s |
| remoto #2 | desktop | 100 | 100 | 100 | 0,30 s | 0,001 | 12 ms | 0,30 s |
SEO 63 per il `noindex` voluto.

Obiettivi: LCP ≤ 2,5 s ✅ · CLS ≤ 0,1 ✅ · Accessibility ≥ 95 ✅ (100) · **TBT ≤ 200 ms: raggiunto su desktop, NON su mobile**
(210–310 ms tipici in laboratorio con CPU 4×, picco 565 ms in un run remoto con macchina condivisa da 10 siti).
Lavoro fatto per ridurlo (da 693 ms iniziali): init GSAP differita e ordinata per sezione (`components/sched.ts`), confini
Suspense per idratare le sezioni in task separati, trigger da 46 a 15 (rotta e miscela attiva calcolate in un solo trigger, tween
del diario dentro la timeline invece di trigger `containerAnimation`), niente refresh di ScrollTrigger al `load`, stato della
navigazione locale alla plancia (nessun re-render dell'albero). Il residuo è idratazione React (~1400 nodi) + misure di layout dei
pin; il passo successivo sarebbe spostare il markup statico fuori dai componenti client.

## Revisione visiva (screenshot desktop e mobile, 10/50/90 % di ogni sezione + scroll progressivo)
Correzioni fatte dopo la prima revisione:
1. Header trasparente illeggibile su carta → plancia con fondo solido semitrasparente e filetto (anche la barra rotta mobile).
2. Etichetta attiva della rotta sovrapposta ai contenuti → capsula scura, etichette solo su hover/focus, numero attivo in ambra.
3. Rotta del diario che tagliava il titolo → rotta abbassata al 28,5 % (29 % mobile), leg spostate al 35 vh.
4. Citazione finale senza spazi ("Lecoselentehanno") → spazi fuori dagli inline-block.
5. Tappa attiva sbagliata durante i pin → misura sul pin-spacer.
6. Contrasto: fade al 25 % dei colli (axe 1.7:1) rimosso; kicker e didascalie su iuta scuriti (≥ 4.5:1).
7. Packshot Bar/Arabica troppo ingranditi (sorgenti 468–562 px) → altezza ridotta a ≤ 46 vh per non sgranare.
8. Titolo hero in reduced-motion coperto dall'header → riposizionato.
9. Vincolo Netlify: la linea di rotta desktop ora finisce ≥ 110 px sopra il fondo (zona badge 210×72 libera); test remoto PASS
   con il controllo di sovrapposizione.

## Non verificato
FPS e memoria su dispositivi fisici (iPhone/Android reali); Safari/Firefox (test solo Chromium); INP reale sul campo; resa del font
variabile su Windows. La "Gold Medal 2020" è riportata come indicata dal brand, senza verifica esterna.

## Autovalutazione (1–10)
| Criterio | Voto | Nota |
|---|---|---|
| Originalità | 9 | il ricordo di Nino come sceneggiatura dei 6 beat; diario di bordo, manifesto di carico, oblò |
| Qualità cinematografica | 9 | sequenza 15 s continua a keyframe condivisi, grading freddo→caldo, dissolvenze in nebbia |
| Impatto visivo | 9 | hero pinnata, porta della torrefazione, oblò con pack ufficiali |
| Fedeltà al brand | 9 | logo 2025 ufficiale, colori dei pack come segnaletica, foto e testi ufficiali, packshot reali |
| Storytelling | 9,5 | ogni didascalia è una frase del racconto ufficiale; autenticità Genova risolta |
| Animazioni | 9 | rotta che si disegna con prua, scrub morbidi, clip-path, parallasse; reduced-motion curato |
| Design | 9 | sistema nautico coerente, tipografia a larghezza variabile |
| Mobile | 9 | sequenza verticale dedicata, rotta orizzontale touch, layout dedicati |
| Prestazioni | 7,5 | LCP/CLS/a11y ottimi; TBT mobile sopra soglia |
| Completezza commerciale | 9 | 21 prodotti reali con link, shop, Mondo Bar, private label, contatti, blog |
