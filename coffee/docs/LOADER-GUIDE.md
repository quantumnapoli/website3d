# Loading e animazione d'ingresso: guida per i siti del Lab

Ogni sito ha il **proprio loading** (diverso da tutti gli altri) e, subito dopo, la **propria animazione d'ingresso** nella hero.
Il loading racconta il concept del brand con il linguaggio del suo design system; non è una barra generica.

Implementazione di riferimento (struttura, non estetica): `apps/portfolio/components/Loader.tsx` + `apps/portfolio/components/Lab.tsx` (blocco `onReveal`) + `apps/portfolio/app/layout.tsx`.
Parte tecnica condivisa: `packages/kit/src/preloader.ts`. **Non modificare il kit**: se manca qualcosa, segnalalo nel report.

## 1. Cosa fa il kit (non rifarlo)

`getPreloader(opts)` (solo client, istanza unica) gestisce:

- **Progresso reale**: font, poster della hero (`img[data-sequence-poster]`), primi fotogrammi della sequenza (il primo `canvas[data-sequence]`, via evento `lab:seq`) e, con `images: '<selettore>'`, immagini a scelta. Il progresso mostrato è `min(reale, rampa del tempo minimo)`, addolcito e monotono, con un piccolo «respiro» iniziale (~18 %) se la rete è lenta; dopo `max` (7 s) si entra comunque.
- **Fasi** su `<html data-intro="loading|reveal|done">` e sull'overlay `[data-preloader]`: `data-state`, `data-pct` (0–100) e la custom property `--pre` (0–1, aggiornata a ogni frame solo sull'overlay: usala in CSS con `calc()` per grafica pilotata dal progresso).
- **Scroll bloccato** finché il loading è visibile (wheel, touch, tasti di scorrimento) e **resto della pagina `inert`**; ripristinati da `release()`.
- **Lettori di schermo**: l'elemento `[data-pre-status]` riceve «Caricamento 25 %…» e «Caricamento completato».
- **Reduced motion** (`pre.reduced`, minimo 700 ms) e **deep link** `#ancora` (`pre.skip`): il sito fa solo una dissolvenza breve.
- **Rete di sicurezza**: se la tua regia non chiama `reveal()`/`release()`, il kit chiude tutto dopo `max + 3,5 s`.

API: `pre.subscribe(p => …)` (a ogni frame), `pre.ready` (promessa: progresso = 1), `pre.reveal()` (l'ingresso può partire: `data-intro="reveal"`), `pre.release()` (fine: sblocca scroll, `data-intro="done"`), `pre.progress`, `pre.real`, `pre.reduced`, `pre.skip`.
Nella hero: `onReveal(() => …)` da `@lab/kit/preloader` (parte subito se il loading è già finito o assente).

## 2. Cosa deve fare il tuo sito

### 2.1 Layout (`app/layout.tsx`)
```tsx
<html lang="it" … data-intro="loading" suppressHydrationWarning>
  <body>
    <noscript><style>{'[data-preloader]{display:none!important}'}</style></noscript>
    …
```
L'overlay è renderizzato **dal server** (si vede al primo paint, prima dell'idratazione) e senza JavaScript viene nascosto dal `<noscript>`.
**Il `<noscript>` va nel `<body>`, NON in un `<head>` dichiarato nel layout**: Netlify inietta un commento HTML dentro l'`<head>` e, se il layout dichiara un proprio `<head>`, React non riesce a idratare (errore minificato #418). Il problema compare solo sul sito pubblicato, non in locale: controllalo con `test.mjs --remote`.

### 2.2 Il componente `components/Loader.tsx` (`'use client'`)
- Root: `<div ref className="…" data-preloader data-state="loading">` con `position: fixed; inset: 0; z-index` sopra a tutto (anche sopra header e nav del sito).
- Dentro, un `<span data-pre-status role="status" aria-live="polite">` visivamente nascosto (clip 1×1 px, **non** `display:none`) con un testo iniziale sensato («Caricamento di …»).
- La grafica è **decorativa** (`aria-hidden="true"`).
- Rete di sicurezza CSS indipendente da JS: `animation: pre-failsafe .4s 14s both` con `@keyframes pre-failsafe { to { opacity: 0; visibility: hidden } }`.
- Nell'effetto: `const pre = getPreloader({ min, … })`, `pre.subscribe` per ciò che non basta con `--pre`, poi `pre.ready.then(uscita)`.
- L'**uscita** è una timeline GSAP con una meccanica propria del brand (vedi §4). A circa metà (quando il sipario/pannello/velo sta scoprendo la hero) chiama `pre.reveal()`; **al termine** `pre.release()` e smonta l'overlay (`setGone(true)`).
- `pre.skip` / `pre.reduced`: `pre.reveal()` subito e dissolvenza (`autoAlpha`) ≤ 0,4 s, poi `release()`; nessuna trasformazione.
- Pulisci tutto nel cleanup (`off()`, `ctx.revert()`).

### 2.3 Tempi
- `min` (dall'inizio della navigazione): **1400–1800 ms**. Con rete veloce il loading deve **finire (`done`) entro ~3,8 s**; uscita 1,4–2,0 s. Oltre `~7,5 s` il test avvisa.
- Non allungare artificialmente: il minimo serve solo a far leggere la regia.

### 2.4 Ingresso nella hero (animazione d'ingresso)
- Gli stati iniziali si impostano **con GSAP** (`gsap.set`) nell'effetto della hero, **solo se non reduced-motion**. Non nascondere nulla con CSS legato a `data-intro` (senza JS la pagina deve restare leggibile).
- La timeline d'ingresso parte da `onReveal(() => tl.play())` e firma il brand (titolo, nav/HUD, elementi propri della hero, sequenza: un movimento di camera come push-in o assestamento). Dura 1,2–2,2 s.
- Non toccare le proprietà già pilotate da ScrollTrigger sullo stesso elemento: anima un wrapper interno o proprietà diverse e verifica che lo scrub della hero (pin, sequenza) resti identico.
- Con `data-intro` ≠ `done` la hero è ferma al fotogramma 0: l'ingresso non deve spostare il layout (nessun CLS: solo `transform`, `opacity`, `clip-path`).

## 3. Vincoli (tutti verificati dai test)

1. **Robustezza**: il loading non deve mai intrappolare l'utente. Senza JS → nascosto (`noscript`); con JS rotto → svanisce da solo (CSS); in ogni caso `data-intro` arriva a `done`.
2. **Prestazioni**: LCP mobile ≤ 2,5 s, CLS ≤ 0,1, INP ≤ 200 ms invariati. **CLS: anima SOLO `transform`, `opacity`, `clip-path`** (e proprietà di sola pittura come colore o box-shadow). Animare `width`, `height`, `top`, `left`, `margin`, `gap`, `padding` o `font-size` produce layout shift anche dentro un overlay fisso: Chrome li conta (lo abbiamo misurato: CLS 0,22 con un loading che animava width/height). Per ingrandire un elemento usa `scale` (tecnica FLIP) o `clip-path`. `test.mjs` misura il CLS fino alla fine di loading e ingresso e fallisce oltre 0,1. Niente richieste di rete aggiuntive, niente nuove librerie. Grafica in CSS/SVG inline/GSAP; se serve un'immagine, riusa una già nella pagina (logo, poster). Anima `transform`/`opacity`/`clip-path`; evita `filter: blur` a tutto schermo su mobile e animazioni di layout su molti elementi.
3. **Accessibilità (WCAG 2.2 AA)**: testo del loading con contrasto ≥ 4,5:1; nessun lampeggio > 3 volte al secondo; nessun elemento focalizzabile nell'overlay (il kit rende il resto `inert`); `prefers-reduced-motion` rispettato; la pagina è leggibile subito dopo `done`.
4. **Mobile**: il loading è progettato anche in verticale (390×844) e non solo ridimensionato; zona in basso a destra libera (badge Netlify 205×68 px) anche qui.
5. **Identità**: palette, tipografia (solo i font del sito), forme e linguaggio di movimento del design system del brand. Dati e frasi reali del brand (`docs/RESEARCH.md`), nessuna invenzione; se compare una cifra (anni, coordinate…) deve essere un fatto verificato o una scelta di regia dichiarata.
6. **Unicità**: non copiare il loading del portfolio né quello di un altro sito. Rispetta la «famiglia di uscita» assegnata (§4): così i dieci effetti restano diversi tra loro.

## 4. Direzioni e famiglie di uscita (una per sito, non si ripetono)

| Sito | Loading (idea di partenza) | Famiglia di uscita |
|---|---|---|
| Caffen | pianta d'architetto che si disegna (linee SVG, quote, livelli 00→100 in mono) | **solai**: 5–6 lastre di cemento che scorrono in orizzontale, alternate e sfalsate |
| Caffè Moreno | tipografia cinetica: «NAPOLI» a lettere enormi che si riempie di rosso come una tazza; contatore in Anton | **lama diagonale** rossa che spazza e scopre |
| Kenon | quadrante: lancette che girano all'indietro, anni 2026 → 1892 | **iride circolare** a bordo netto (cerchio che si apre) |
| BrasCafè | germoglio che cresce, foglie, ciliegia che passa dal verde al rosso | **forma di seme/foglia**: apertura ellittica (clip-path) |
| Italmoka | buio, scintilla, miccia che brucia, braci che salgono | **inondazione di luce** calda (radiale, sfumata) che si dissolve |
| Evan Caffè | avvio industriale: log mono «CHECK 01/09», barra segmentata, manometro | **serranda** di lamelle d'acciaio che si sollevano |
| Pericaff | cartello di pellicola: conto alla rovescia 8→2, cerchio che spazza, graffi e grana | **letterbox**: le bande nere si aprono dal 2.39:1 al pieno schermo, dopo un flash di fotogramma |
| Caffè OPERA | didascalia museale, sale della pianta che si accendono, la goccia che si forma | **portale/varco**: un rettangolo-porta che cresce fino a tutto schermo (dolly-in) |
| Moka Extra | velluto, monogramma ricamato che si disegna, riflessi sul tessuto | **sipario**: due ante di velluto che si aprono in orizzontale |
| Caffè ACO | carta nautica: rotta SVG che si disegna, coordinate, fascio del faro | **nebbia che si alza**: velo sfumato che sale e scopre il porto |
| Portfolio (fatto) | dieci fotogrammi che si impressionano | pannelli colorati che si aprono verso l'alto |

## 5. Come testare (obbligatorio)

Tutti i comandi pesanti passano da `bash scripts/heavy.sh …` (dalla cartella `coffee/`).

1. Build: `bash scripts/heavy.sh npm run build -w apps/<slug>`
2. Regole: `bash scripts/heavy.sh node scripts/test.mjs --only=<slug>` (verifica anche: `<html data-intro>` presente, `[data-preloader]` nell'HTML iniziale, `<noscript>`, `data-intro="done"` entro 15 s, nessun overlay/inert residuo).
3. **Guardalo davvero**: `bash scripts/heavy.sh node scripts/intro-shots.mjs --only=<slug>` (desktop), poi con `--mobile` e con `--throttle` (rete lenta, si vede il progresso reale). Apri `.test-output/coffee/intro/<tag>/foglio.jpg` e correggi ciò che non convince (taglio, sovrapposizioni, salti, testo illeggibile, vuoti). Itera finché il risultato è da regia, non da prova tecnica.
4. Prestazioni e accessibilità dopo il deploy: `node scripts/lh.mjs --only=<slug> --remote`, `node scripts/a11y.mjs --only=<slug>`, `node scripts/inp.mjs --only=<slug>`.
5. Pubblica come in `docs/PRODUCTION.md` (strumento `deploy-site` del connettore Netlify → `bash scripts/deploy.sh <slug> "<proxy-path>"`), poi `node scripts/test.mjs --only=<slug> --remote` e `node scripts/intro-shots.mjs --only=<slug> --remote`.

## 6. Consegna

- Codice nel tuo sito (`components/Loader.tsx`, modifiche a layout, hero e CSS).
- `apps/<slug>/docs/CREATIVE.md`: sezione «Loading e ingresso» (idea, tempi, famiglia di uscita, perché è del brand). `docs/DESIGN-SYSTEM.md`: i token di movimento usati. `docs/QA.md`: esiti reali di test, Lighthouse, a11y, INP e come hai verificato mobile e rete lenta.
- Nessun commit/push (lo fa il coordinatore). Non toccare kit, script, `sites.json`, altri siti. Niente `npm install`.
- Report finale: URL, righe reali di `test.mjs --remote` (con la durata del loading), numeri di Lighthouse/INP, descrizione di loading, uscita e ingresso, criticità residue.
