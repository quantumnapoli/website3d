# Caffè ACO — The Coffee Voyage · design system

Token in `styles/globals.css` (`:root`). Nessun componente condiviso con gli altri siti del Lab (solo il kit tecnico invisibile).

## Palette
| Token | Hex | Uso |
|---|---|---|
| `--night` / `--deep` | #0f1a21 / #0b1419 | fondo mare notturno, hero, plancia |
| `--marine` | #1d2e38 | Mondo Bar |
| `--steel` | #3d5462 | testi secondari su carta, rotta pianificata |
| `--fog` / `--mist` | #a9b8c0 / #dde3e3 | testi su scuro |
| `--paper` / `--paper-2` | #ece5d6 / #e3d9c4 | carta nautica (diario, manifesto) |
| `--jute` / `--sand` | #cdb48f / #e2d3b5 | iuta: sezione private label, titoli caldi |
| `--rust` / `--rust-ink` | #a4482a / #8a3a1f | rotta percorsa, timbri, kicker su carta |
| `--amber` | #e39a48 | luce di torrefazione, CTA primaria, waypoint attivo |
| `--ember` | #2a1a10 | torrefazione (dopo il cambio di luce) |
| `--aco` | #3a3029 | marrone del logo ACO: banda CTA, bottone private label |
| `--sig-bar` / `--sig-extrabar` / `--sig-arabica` / `--sig-decaf` | #c23a4b / #c97834 / #c9a23a / #86a3c4 | segnaletica dei pack ufficiali |

Contrasti verificati con Lighthouse/axe (Accessibility 100): testo chiaro su `--night` > 10:1, inchiostro `--ink` su `--paper` ~15:1,
kicker `#5f2512` su iuta > 4.5:1. L'ambra è usata solo come fondo dei bottoni (testo `--ink`, ~9:1) o per testo mono su scuro.

## Tipografia
- **Bricolage Grotesque** variabile (assi `wdth` 75–100 e `opsz`): titoli peso 500–700, interlinea 0.84–1.05, tracking negativo; i valori `font-stretch` 112–124 % del primo disegno vengono limitati al 100 % dal font.
- **Courier Prime** 400/700: carattere da macchina da scrivere per tutto ciò che è «diario di bordo» (kicker, tappe, coordinate, timecode, prezzi, formati, didascalie, timbri), maiuscolo con tracking 0.08–0.18 em.
- *Revisione del coordinamento (29/11/2026):* il primo disegno usava Archivo + IBM Plex Mono, la stessa coppia di Evan Caffè. Ho sostituito entrambi per rendere distinta la tipografia dei dieci siti; layout e scala non sono cambiati.
- Scala: h1 `clamp(3.2rem, 10.5vw, 10.5rem)`, h2 di sezione `clamp(2.2rem, 4.4–8.4vw, …)`, corpo `clamp(15px, .35vw + 14px, 18px)`.
- Font self-hosted da `next/font/google` (nessuna richiesta a Google a runtime).

## Griglia e spaziature
- Gutter `clamp(16px, 4vw, 64px)`; su desktop ≥ 1024 px si riserva `--route-w: 170px` a destra per la linea di rotta.
- Sezioni editoriali a 2 colonne (1fr 1fr / 1.1fr 1fr) con gap 4–8 vw; padding verticale 12–18 vh.
- Pin: hero 650 vh, diario = larghezza della traccia, torrefazione 180 vh (140 vh mobile).

## Componenti
Plancia (header solido semitrasparente: logo ufficiale, ritorno al Lab, CTA shop) · Linea di rotta (7 waypoint cliccabili, riempimento
proporzionale allo scroll; capsula verticale a destra su desktop, barra orizzontale sotto l'header su mobile) · Didascalia-tappa
(card con bordo ambra, meta mono, citazione, fonte) · HUD timecode · Timbro SVG · Leg del diario · Oblò con bulloni · Collo del
manifesto (filetto colore del pack, prezzo mono, chip formati, CTA linea) · Riga di manifesto (n°, foto, nome, dettaglio, prezzo, ↗)
· Filtri a pulsanti `aria-pressed` · Bottoni `btn--signal` / `btn--line` / `btn--ghost` (≥ 44 px) · Dock contatti · Concept-note.

## Stile fotografico
CGI documentaristico (nebbia, luce naturale, 35–100 mm, grana) sempre marcato "CGI · rappresentazione"; foto ufficiali ACO marcate
"Foto ufficiale · caffeaco.it"; packshot ufficiali scontornati per il compositing (mai rigenerati).

## Motion language
Carrellata continua: scrub con lag morbido (0.35–0.6), ease `none` per i movimenti legati allo scroll e `expo/power` solo per gli
ingressi; traslazioni orizzontali lunghe; dissolvenze "in nebbia" (blur + opacità) per i titoli; rotta che si disegna; clip-path
come aperture (porta, oblò, cerchio). Si animano solo transform/opacity/clip-path/variabili CSS. Init GSAP differita e ordinata per
sezione (`components/sched.ts`) per non bloccare il main thread.

## Transizioni
Freddo → caldo come filo conduttore (grading hero, `--warm` della torrefazione, fondo ember), blu notte → carta (diario) → ember →
carta (manifesto) → marine (bar) → iuta (private label) → espresso (approdo).

## Iconografia
Solo segni nautici: punti/waypoint, frecce di prua, timbri circolari, ↗ per i link esterni, ● REC del timecode. Nessuna icon font.

## Navigazione
Skip-link, ancore con `scrollToTarget` (Lenis su desktop), focus visibile ambra, `aria-current="step"` sul waypoint attivo,
"← Coffee Lab" sempre visibile, CTA "Shop ufficiale ↗" sempre nell'header. Zona badge Netlify (in basso a destra 210×72) lasciata
libera da qualsiasi elemento fisso.

## Layout mobile
Sequenza verticale 9:16 dedicata (600×1066, 10 fps); titolo in alto, didascalia in basso a tutta larghezza; diario orizzontale
con leg a 84 vw; torrefazione con fessura più larga; manifesto con righe a due livelli; oblò sostituito dalla foto ufficiale in
ogni collo; rotta orizzontale con target 44×44 px; header compatto ("← Lab", "Shop ↗").
`prefers-reduced-motion`: nessun pin, fotogramma fisso, tappe in griglia statica, rotta già disegnata, nessuna animazione CSS.


## Loading e ingresso: token di movimento (29/11/2026)
| Token | Valore | Dove |
|---|---|---|
| Carta del loading | `--chart` = `--mist` (#dde3e3), inchiostro `--chart-ink` = `--marine` (#1d2e38), secondari `--steel` | `.pre*` in `styles/globals.css` |
| Caldo di uscita | `#e39a48` (ambra) → lampada del faro; `#f2b266` picco del «Voyage» | `Loader.tsx`, `Hero.tsx` |
| Inchiostro del timbro in hero | `#e0794d` (rust schiarito per il fondo scuro) | `.hero__stamp` |
| Tempo minimo loading | 1500 ms; uscita ~1,95 s; ingresso ~2,3 s | `getPreloader({ min: 1500 })`, timeline `Hero.tsx` |
| Easing | uscita `power3.inOut` (velo), `power2.inOut` (foschie), `power2.in` (inchiostro); ingresso `power3.out` / `power3.inOut` (titolo), `power4.in` (timbro), `power2.out` (camera) | |
| Rotta del loading | `--e` = max(`--pre`, `--creep`); `stroke-dashoffset: calc(1 − var(--e))`, `offset-distance: calc(var(--e) × 100%)`, `pathLength=1` | `.pre__draw`, `.pre__prow` |
| Fascio del faro | rotazione continua 3,4 s/giro (CSS), 3 spicchi a opacità .55/.30/.14 + bordo tratteggiato | `.pre__beam` |
| Tipografia | Courier Prime (coordinate 1,7 rem bold, etichette 0,72–0,78 rem maiuscole, tracking .1–.16 em) + Bricolage Grotesque per «Caffè ACO» nella targa | |
| Regola CLS | solo `transform`, `opacity`, `clip-path`, colore, `stroke-dashoffset`, `offset-distance`; i testi che cambiano stanno in riquadri a larghezza fissa | |
| Regola LCP | il testo SVG del timbro conta come candidato LCP: parte da scala 1,3 e misura ≤ 118 px, così resta più piccolo del paragrafo della hero | `Hero.tsx`, `.hero__stamp` |
| Reduced motion | nessuna animazione: dissolvenza 0,4 s del loading, hero senza stati iniziali, timbro e rotta già visibili | |


> **Nota (30/11/2026):** il collegamento «← Lab» / «Coffee Cinematic Lab» citato sopra è stato rimosso da navigazione, menu e footer: dal portfolio si arriva ai siti, non viceversa. Il layout della testata è stato ricomposto senza quella voce.

## Effetti interattivi — «Scia e rotta» (1/12/2026)
`components/Fx.tsx`, montato nel layout dopo i contenuti; parte con `onReveal`, quindi dopo il loading.
Il puntatore lascia cerchi d'acqua ellittici su canvas (disegnato solo finché c'è acqua mossa) e una bussola lo accompagna: l'ago indica la direzione di marcia e la targhetta legge la rotta in gradi. Clic o tocco = sasso nell'acqua.
Regole: elementi decorativi `aria-hidden` con `pointer-events: none`, il cursore di sistema resta visibile; solo `transform`/`opacity` (o canvas); nessun effetto con `prefers-reduced-motion`.

## Audio d'ambiente — «Porto all'alba» (2/12/2026)
`components/Sound.tsx`: risacca (rumore che sale e scende a 0,09 Hz) con la schiuma, campana di una boa ogni 5–10 s e, ogni quattro rintocchi, la sirena lontana di una nave (98 + 123,5 Hz).
Sintetizzato con Web Audio (nessun file, nessun costo di rete). Parte solo dal pulsante `.snd` (bordo sinistro su desktop (a destra c'è la barra delle tappe), bordo destro sotto i 900 px; 44×44 px, `aria-pressed`, etichetta «Attiva/Disattiva l'audio d'ambiente»), sfuma in 1,8 s, si spegne in 0,5 s e si sospende a scheda nascosta. Nessun avvio automatico.
