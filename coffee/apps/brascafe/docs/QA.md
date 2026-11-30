# BrasCafè — QA (risultati reali, 29/11/2026)

Build: `next build` (Next 16.4.6, Turbopack, export statico) → `apps/brascafe/out`. Tutti i comandi pesanti eseguiti con `scripts/heavy.sh`.

## 1. Test automatico locale (`node scripts/test.mjs --only=brascafe --shots`)
```
PASS  brascafe  http://127.0.0.1:43453/
   desktop: sezioni 8 · trigger 6 · seq [{"state":"complete","frame":0,"variant":"desktop"}] · stati frame 5 · link 45
   mobile: sezioni 8 · trigger 6 · seq [{"state":"complete","frame":0,"variant":"mobile"}] · stati frame 4 · link 45
1/1 PASS
```
(«trigger 6» è il conteggio prima di qualsiasi interazione: le coreografie sotto la piega vengono costruite alla prima
interazione — vedi §4 — e a pagina percorsa i ScrollTrigger attivi sono ~60.)

## 2. Lighthouse locale (`node scripts/lh.mjs --only=brascafe`, build di produzione)
| Profilo | Perf | A11y | BP | SEO* | LCP | CLS | TBT | FCP |
|---|---|---|---|---|---|---|---|---|
| Mobile | 96 | 100 | 100 | 63 | 1,2 s | 0,001 | 151 ms | 1,2 s |
| Mobile (build finale con isole server/client) | 93 | 100 | 100 | 63 | 1,5 s | 0,001 | 229 ms | 1,5 s |
| Desktop | 100 | 100 | 100 | 63 | 0,28 s | 0,001 | 4 ms | 0,28 s |
| Desktop (build finale) | 100 | 100 | 100 | 63 | 0,37 s | 0,001 | 5 ms | 0,37 s |

\* SEO basso per scelta: `noindex, nofollow` richiesto dal committente.
Obiettivi in locale: LCP ≤ 2,5 s ✔ · CLS ≤ 0,1 ✔ · TBT ≤ 200 ms ✔/≈ (151–229 ms tra le run) · A11y ≥ 95 ✔. Sul sito pubblicato vedi §3.

Storico delle misure (per trasparenza): prima versione mobile perf 88 / TBT 402 ms / a11y 96 (`aria-prohibited-attr`,
`label-content-name-mismatch`); dopo il montaggio differito della sequenza mobile 82 / TBT 566 ms (variabilità della
macchina condivisa); diagnosi con un profilo CPU 4× e varianti con sezioni disattivate: 99 ms senza animazioni, 178 ms con la
sola hero, ~780 ms con tutto → le coreografie sotto la piega costavano ~600 ms al `load` (refresh di ScrollTrigger).
Correzione: costruzione alla prima interazione, una sezione per task (`lib/engage.ts`) → TBT 151–220 ms nelle ultime due misure.

## 3. Test remoto e Lighthouse remoto (https://brascafe-coffee-concept.netlify.app, deploy `6b0c1ec888ee9bc65b89972e`)
```
PASS  brascafe  https://brascafe-coffee-concept.netlify.app
   desktop: sezioni 8 · trigger 6 · seq [{"state":"complete","frame":0,"variant":"desktop"}] · stati frame 5 · link 45
   mobile: sezioni 8 · trigger 6 · seq [{"state":"complete","frame":0,"variant":"mobile"}] · stati frame 4 · link 45
1/1 PASS   (include il nuovo controllo «overlap badge Netlify»: nessuna sovrapposizione)
```
| Lighthouse remoto | Perf | A11y | BP | LCP | CLS | TBT |
|---|---|---|---|---|---|---|
| Mobile (run 1) | 86 | 100 | 100 | 1,04 s | 0,003 | 420 ms |
| Mobile (run 2) | 85 | 100 | 100 | 0,96 s | 0,003 | 461 ms |
| Desktop (run 1/2) | 100 | 100 | 100 | 0,38 s | 0,002 | 5–6 ms |

**TBT mobile remoto sopra l'obiettivo (≤ 200 ms).** Profilo CPU 4× del sito pubblicato (2 misure, TBT 410 / 362 ms):
- `/.netlify/scripts/hud?variant=public` (badge «Powered by Netlify», iniettato dalla piattaforma, da non toccare): **un task lungo di 243–271 ms** (+60 ms) da solo;
- nostro avvio (React + Next + GSAP): 212–246 ms + task < 75 ms; parsing HTML 148 ms (payload RSC 75 KB).
In locale (stesso build, senza script Netlify) il TBT mobile è 151–229 ms. Interventi già fatti per ridurlo: coreografie sotto la piega
costruite alla prima interazione (`lib/engage.ts`), sezioni statiche come Server Component con isole client solo per gli
effetti (`components/Motion.tsx`, `CatalogMotion.tsx`, `FinaleSeq.tsx`), sequenza montata dopo il `load`, pin dell'hero in idle.
Le misure sono state prese su una macchina condivisa con altri 9 build/test in parallelo: variabilità ±150 ms tra run identici.

## 4. Correzioni fatte dopo la revisione degli screenshot (desktop 1440×900 e mobile 390×844)
1. Hero nera: il wrapper di `<ScrollSequence>` riceveva `position: relative` inline (altezza 0) → passato `style={{position:'absolute', inset:0}}`.
2. Titolo hero e didascalia del beat 1 sovrapposti → intro che sfuma entro il 7% del pin, beat 1 al 7,5%; beat riallineati sui fotogrammi reali (0 / 0,20 / 0,31 / 0,40 / 0,57 / 0,79).
3. Finale: parole del titolo senza spazi (inline-block) → spazio fuori dagli span; titolo sovrapposto al logo della tazzina → immagine nel 60% destro, `object-position 30%`, titolo max 9ch; su mobile immagine verticale sopra e testo sotto.
4. «Seme» finale dell'hero sovrapposto alla firma su desktop → maschera spostata a sinistra (`inset(11% 50% 11% 9%)`), firma a destra.
5. Angoli scuri in fondo al catalogo (ellisse della «pelle» troppo piccola) → `ellipse(160% 150%)`.
6. Tag «Foto» tagliato dal raggio della foto private label → spostato a destra.
7. Barra mobile: «Shop ↗» e «← Lab» tagliati a 390 px → padding 14 px, logo 82 px, numero tappa nascosto.
8. Catalogo mobile a 1 colonna con immagini enormi → 2 colonne fino a 340 px.
9. Card d'origine: lo sfalsamento organico era annullato dal transform GSAP → `margin-top` con `sin()`.
10. Accessibilità: `aria-label` su `<p>` (vietato) → testo `sr-only`; link «Acquista» con nome diverso dal testo visibile → testo visibile + `sr-only`; `div` con `aria-labelledby` → `role="group"`; titoli h2 dei capitoli mai nascosti (ordine dei titoli).
11. Vincolo badge Netlify (201×64 in basso a destra): nessun elemento fisso interattivo nella zona right 0–210 / bottom 0–72 — menu mobile con padding inferiore 96 px, CTA della firma hero su mobile a `bottom: 96px`, tag del capitolo acciaio spostato in alto, indicatore di scroll senza eventi puntatore. La barra superiore non è mai trasparente sopra testo: gradiente scuro solo sull'hero (immagine), fondo pieno in tutti gli altri capitoli.

## 5. Verifiche manuali / non verificato
- Verificati: navigazione a tappe (click → scroll Lenis/nativo), menu a tutto schermo mobile (Esc chiude, focus sul primo link), filtri catalogo (Flip), fallback poster se la sequenza non carica (poster `<picture>` desktop/mobile sopra il canvas finché il primo fotogramma è disegnato), `prefers-reduced-motion` (CSS dedicato: niente pin, beat tutti visibili, sequenza ferma sull'espresso).
- **Non verificato**: fps reali su dispositivi fisici (iPhone/Android di fascia bassa), Safari iOS reale, lettori di schermo reali (solo audit axe di Lighthouse), INP sul campo.
- Peso: sequenza desktop 9,8 MB (≤ 12), mobile 6,1 MB (≤ 7), caricamento progressivo dopo il `load`; sequenza del finale 2–2,5 MB montata solo vicino al finale.

## 6. Deploy
- Netlify siteId `73bc9c9f-c607-41f8-bf03-e0c3813ceeaf` → https://brascafe-coffee-concept.netlify.app (export statico, `scripts/deploy.sh`).
- Deploy finale: `6b0c1ec888ee9bc65b89972e` — stato «ready»; test remoto PASS (§3).
- Filtro del catalogo verificato sul build finale (Playwright): Tutti 12 → Cialde ESE 2 → Tutti 12, nessun errore console, 62 ScrollTrigger a pagina percorsa.

## 7. Autovalutazione (1–10, criteri del committente)
| Criterio | Voto | Note |
|---|---|---|
| Originalità | 9 | doppio binario «filiera / BrasCafè» come idea di regia, cambio di luce natura→acciaio, nav a sentiero |
| Qualità cinematografica | 9 | 4 clip MAGI-2 concatenate su fotogramma reale, continuità alba→espresso; un breve morph a 2,4 s nella clip B |
| Impatto visivo | 9 | hero pinnata a tutto schermo, maschere organiche, fessura di luce, packshot in compositing |
| Fedeltà al brand | 9 | logo, font del sito (Instrument Sans), colori del logo, packshot e foto ufficiali, tazzina ufficiale nel finale |
| Storytelling | 9 | 6 tappe = 6 capitoli; distinzione esplicita tra filiera generale e pratiche documentate, con fonti |
| Qualità delle animazioni | 9 | organiche (sine/power2) in natura, meccaniche (steps) solo nello stabilimento |
| Design | 9 | sistema tipografico Fraunces/Instrument Sans con asse wdth per la voce tecnica |
| Esperienza mobile | 9 | sequenza 9:16 dedicata, chip di tappa + menu, carosello scala, finale verticale |
| Prestazioni | 8 | locale mobile 93–96 / desktop 100; remoto mobile 85–86 per il TBT (script badge Netlify ~250 ms + avvio React ~220 ms) |
| Completezza commerciale | 9 | shop + 12 schede prodotto, ufficio, bar, private label, rivenditori, visite, contatti |

## Revisione del coordinamento (2026-11-29)

- **INP.** `lib/engage.ts` eseguiva la prima sezione dentro l'handler del primo tocco e le successive con `setTimeout(0)` prima del paint.
  - Correzione: la costruzione parte dopo il paint successivo (`requestAnimationFrame` → `setTimeout`) e avanza di una sezione per periodo di inattività (`requestIdleCallback`, timeout 250 ms).
  - INP stimato (`scripts/inp.mjs`, mobile, CPU 4×): da **256 ms a 128 ms**.
- **Verifica.** Test locale e remoto PASS. Deploy `6b0c29dd96bf644587a9bf0b`.

## 9. Loading e ingresso («Il germoglio») — esiti reali (29/11/2026)
Deploy: `6b0c5c7bc140db9009cb9eb5` → https://brascafe-coffee-concept.netlify.app.
```
PASS  brascafe  https://brascafe-coffee-concept.netlify.app        (test.mjs --remote)
   desktop: sezioni 8 · trigger 6 · seq [{"state":"complete","frame":0,"variant":"desktop"}] · stati frame 5 · link 45 · loading 3.5s · CLS 0.016
   mobile: sezioni 8 · trigger 6 · seq [{"state":"complete","frame":0,"variant":"mobile"}] · stati frame 4 · link 45 · loading 3.4s · CLS 0.0006
```
Locale: `loading 3.2s · CLS 0.0011` (desktop) / `3.2s · 0.0007` (mobile). Fasi (intro-shots, locale): `reveal@2.18s · done@3.27s` (desktop), `reveal@2.17s · done@3.37s` (mobile).
| Misura (sito pubblicato) | Esito |
|---|---|
| Lighthouse mobile | perf 79–80 · a11y 100 · BP 100 · LCP 0,96–1,01 s · CLS 0,003 · TBT 528–574 ms |
| Lighthouse desktop | perf 96 · a11y 100 · BP 100 · LCP 0,34 s · CLS 0,002 · TBT 0 ms |
| `a11y.mjs` | axe WCAG 2.2 AA: 0 violazioni · Tab 55 elementi |
| `inp.mjs` | INP stimato 136 ms (2ª peggiore 96 ms), 6 interazioni, CPU 4× |
- **Primo gesto dopo il loading** (prova Playwright, CPU 4×, build locale): durante il loading wheel/scroll vengono ignorati (scrollY 0); dopo `data-intro="done"` il primo gesto scorre normalmente (700 px) e `lib/engage.ts` costruisce le coreografie (67 trigger desktop, 61 mobile). INP locale del primo tocco su mobile: 160–168 ms (≤ 200).
- **Mobile**: foglio `intro-shots --mobile` (390×844): pianta in verticale, didascalia in basso a sinistra, zona in basso a destra libera, chip di tappa e azioni entrano dopo l'apertura. **Rete lenta** (`--throttle`): il poster arriva tardi, il progresso resta sui primi stadi (seme/germoglio) e il kit conclude a 7 s (`reveal@9,3s · done@10,5s` con la macchina sotto carico): comportamento atteso, ma la pianta resta ferma a lungo.
- TBT mobile remoto salito di ~100 ms rispetto a prima del loading (420–461 → 528–574 ms): costo del loading (SVG + `--pre` per frame) e della preparazione dell'ingresso; LCP e INP restano nei limiti. Il TBT era già oltre 200 ms per lo script `hud` di Netlify (vedi §3).
- Regola CLS: si animano solo `transform`, `opacity`, `clip-path`, `stroke-dashoffset`/colore; il filo del sentiero usa `transform: scaleX(var(--draw))`.
- `<noscript>` nel `<body>`, nessun `<head>` dichiarato nel layout: nessun errore di idratazione sul sito pubblicato (test remoto senza pageerror).
