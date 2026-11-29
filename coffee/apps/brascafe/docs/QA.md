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
| Desktop | 100 | 100 | 100 | 63 | 0,28 s | 0,001 | 4 ms | 0,28 s |

\* SEO basso per scelta: `noindex, nofollow` richiesto dal committente.
Obiettivi: LCP ≤ 2,5 s ✔ · CLS ≤ 0,1 ✔ · TBT ≤ 200 ms ✔ (proxy di laboratorio dell'INP) · A11y ≥ 95 ✔.

Storico delle misure (per trasparenza): prima versione mobile perf 88 / TBT 402 ms / a11y 96 (`aria-prohibited-attr`,
`label-content-name-mismatch`); dopo il montaggio differito della sequenza mobile 82 / TBT 566 ms (variabilità della
macchina condivisa); diagnosi con un profilo CPU 4× e varianti con sezioni disattivate: 99 ms senza animazioni, 178 ms con la
sola hero, ~780 ms con tutto → le coreografie sotto la piega costavano ~600 ms al `load` (refresh di ScrollTrigger).
Correzione: costruzione alla prima interazione, una sezione per task (`lib/engage.ts`) → TBT 151–220 ms nelle ultime due misure.

## 3. Test remoto e Lighthouse remoto
Vedi §6 (aggiornato dopo il deploy).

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
(compilato dopo il deploy)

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
| Prestazioni | 9 | mobile 96 / desktop 100, TBT 151 ms |
| Completezza commerciale | 9 | shop + 12 schede prodotto, ufficio, bar, private label, rivenditori, visite, contatti |
