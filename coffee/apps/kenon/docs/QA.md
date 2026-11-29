# KENON · THE TIME MACHINE — QA (29/11/2026)

Build di produzione: `next build` (Next 16.4.6, export statico) → `apps/kenon/out`. Tutti i comandi pesanti via
`scripts/heavy.sh`.

## 1. Test automatico locale (`node scripts/test.mjs --only=kenon --shots`)
```
PASS  kenon  http://127.0.0.1:38599/
   desktop: sezioni 9 · trigger 11 · seq [{"state":"complete","frame":0,"variant":"desktop"}] · stati frame 4 · link 29
   mobile: sezioni 9 · trigger 11 · seq [{"state":"complete","frame":0,"variant":"mobile"}] · stati frame 5 · link 29
1/1 PASS
```
(Ultimo giro dopo le correzioni della zona badge Netlify, controllo "overlap badge Netlify" incluso nel test.)

## 2. Test remoto (`--remote`, https://kenon-coffee-concept.netlify.app)
Deploy `6b0c1558dd1d4854ff0602ed` (stato "ready").
```
PASS  kenon  https://kenon-coffee-concept.netlify.app
   desktop: sezioni 9 · trigger 11 · seq [{"state":"complete","frame":0,"variant":"desktop"}] · stati frame 3 · link 29
   mobile: sezioni 9 · trigger 11 · seq [{"state":"complete","frame":0,"variant":"mobile"}] · stati frame 4 · link 29
1/1 PASS
```

## 3. Lighthouse (build di produzione, server locale senza gzip — valori prudenti)
| Run | Form | Perf | A11y | BP | SEO* | LCP | CLS | TBT | Byte iniziali |
|---|---|---|---|---|---|---|---|---|---|
| finale #1 | mobile | 95 | 100 | 100 | 63 | 1,50 s | 0 | 179 ms | 8 377 KB |
| finale #2 | mobile | 90 | 100 | 100 | 63 | 1,50 s | 0 | 339 ms | 8 377 KB |
| finale #1 | desktop | 100 | 100 | 100 | 63 | 0,37 s | 0 | 3 ms | 10 946 KB |
| finale #2 | desktop | 100 | 100 | 100 | 63 | 0,36 s | 0 | 17 ms | 10 946 KB |
| precedenti (stessa architettura, 5 run) | mobile | 91–95 | 100 | 100 | 63 | 1,65 s | 0 | 145 / 210 / 218 / 224 / 297 ms | 8 394 KB |
| **remoto Netlify** | mobile | 93 | 100 | 100 | 63 | 0,96 s | 0,003 | 304 ms | 7 830 KB |
| **remoto Netlify** | desktop | 100 | 100 | 100 | 63 | 0,42 s | 0,001 | 9 ms | 10 401 KB |

\* SEO basso per scelta (`noindex`).

**Lettura onesta del TBT mobile**: su 7 misure locali il TBT varia da 145 a 339 ms (mediana ≈ 218 ms) con lo stesso
codice: la macchina è condivisa con altri 9 siti in lavorazione e la varianza è ambientale. L'obiettivo ≤ 200 ms è
raggiunto in 2 run su 7: **non lo dichiaro raggiunto in modo stabile**. LCP ≤ 2,5 s, CLS ≤ 0,1 e Accessibility ≥ 95
sono rispettati in tutte le misure. Byte "iniziali" alti perché Lighthouse conta i fotogrammi della sequenza caricati in
modo progressivo dopo l'idratazione (desktop 9,5 MB, mobile 6,7 MB): non bloccano LCP.

Interventi fatti per il TBT (profilazione con CPU 4×): da 42 a 11 ScrollTrigger (capitoli, reveal, contatori e passi
del metodo spostati su IntersectionObserver + transizioni CSS), un solo refresh accodato invece di 3–4, niente refresh
al `load`, regia delle sezioni sotto la piega e quadrante avviati in `requestIdleCallback`, rimossa una custom
property aggiornata a ogni frame sul `documentElement`, un peso di font in meno. Il costo residuo è soprattutto
layout/stile del primo render con 3 famiglie di font (misurato: senza web font il primo task scende da ~250 a ~70 ms
a 4×) e l'idratazione React.

## 4. Revisione visiva (screenshot 10/50/90% di ogni sezione, desktop 1440×900 e mobile 390×844)
Problemi trovati e corretti:
1. `main > section { position: relative }` smetteva di valere quando GSAP avvolge la sezione nel `.pin-spacer` →
   la traccia orizzontale usciva dal contenitore (scroll orizzontale 5 158 px): selettore cambiato in `section[id]`.
2. La sequenza hero copriva < 3 stati nel test (hero = 15% della pagina): aggiunta la seconda sequenza dell'epilogo
   (orologio che si riavvolge), che è anche un quarto momento cinematico.
3. Quadrante fisso in basso a sinistra sovrapposto a didascalie e al quadrante del metodo → spostato in una "colonna
   del tempo" a sinistra a metà altezza, con margini di colonna dedicati (132 px).
4. Cronologia: pannelli sovrapposti al titolo, rotaia sotto il quadrante, testo seppia illeggibile sul fondo notte,
   stampe che tornavano seppia → pannelli ancorati in basso, rotaia spostata, accenti oro di notte, sviluppo calcolato
   sulla posizione reale della traccia (dopo lo scrub) e permanente dopo il centro.
5. Packshot Karamell con riflesso bianco sotto la latta (scontorno) → rifatto ritagliando il riflesso.
6. Catalogo: cinque card identiche con la stessa foto "Bar rossa" → card di gruppo per le miscele che sul sito
   ufficiale condividono la stessa confezione.
7. Hero mobile: didascalia finale sovrapposta al testo del beat 6 → nascosta su mobile.
8. Vincolo piattaforma Netlify: zona in basso a destra (210×72) lasciata libera — HUD/timecode dell'hero, rotaia della
   cronologia e note CGI spostate; su mobile HUD e rotaia a 84 px dal fondo.
9. Testata mobile: sfondo opaco (crema/inchiostro secondo la sezione) per non sovrapporsi a testo leggibile.
10. `prefers-reduced-motion`: verificato con Playwright (1 solo trigger, nessun pin, nessuno scroll orizzontale,
    fotogramma 90 = bar storico con il beat III corrispondente, timeline verticale).

## 5. Accessibilità
Lighthouse a11y 100 mobile e desktop. Skip-link, un solo H1, gerarchia H2/H3, focus visibile, `aria-current` sul
capitolo attivo, tablist del catalogo con frecce ←/→, target ≥ 24 px con passo ≥ 28 px sul quadrante (≥ 44 px su
mobile), alt descrittivi sulle foto ufficiali, canvas con `aria-label`, contrasti da DESIGN-SYSTEM (≥ 4,5:1 per il
testo). Nessuna informazione trasmessa solo dal movimento (testi e date restano nel DOM).

## 6. Non verificato
- fps reali su dispositivi fisici (iPhone/Android di fascia bassa) e Safari/Firefox: test solo su Chromium headless.
- INP reale (usato TBT di laboratorio come proxy).
- Il badge «Powered by Netlify» (iniettato dalla piattaforma) non è stato toccato: la zona 210×72 in basso a destra è lasciata libera.

## 7. Autovalutazione (1–10, criteri del committente)
| Criterio | Voto | Nota |
|---|---|---|
| Originalità | 9 | quadrante-navigazione, stampe che si sviluppano, spazzata della lancetta, iris-out, orologio che si riavvolge |
| Qualità cinematografica | 9 | 3 clip MAGI-2 a fotogrammi condivisi, nessuno stacco; prodotto fedele nel frame finale |
| Impatto visivo | 9 | contrasto carta/lacca, numerali Bodoni giganti, oro del packaging |
| Fedeltà al brand | 9 | logo ufficiale, packshot ufficiali, palette dal packaging, claim e testi del brand; font Intelo non usato (licenza) |
| Storytelling | 9 | solo date verificate, archivio vero vs ricostruzioni dichiarate, cerchio narrativo prologo/epilogo |
| Qualità animazioni | 9 | scrub misurati, transform/opacity/clip-path, viraggi con layer pre-renderizzati |
| Design | 9 | sistema editoriale coerente, colonna del tempo, catalogo a quadranti |
| Esperienza mobile | 9 | sequenza 9:16 dedicata, barra temporale, testata opaca, pin accorciati |
| Prestazioni | 7 | LCP/CLS/a11y ottimi; TBT mobile 145–339 ms in locale (mediana ~218), 304 ms sul remoto: sopra l'obiettivo nella maggior parte delle run |
| Completezza commerciale | 8 | B2B reale (form ufficiale, email, telefono, fiere, formazione); il brand non ha shop né rivenditori pubblicati |
