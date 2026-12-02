# Caffè OPERA — design system "Galleria"

Implementazione: `app/globals.css` (custom properties su `:root`), componenti in `components/`.

## Palette
| Token | Valore | Uso |
|---|---|---|
| `--wall` | `#f3f1ec` | parete bianca galleria (sfondo principale) |
| `--wall-2` | `#ebe7e0` | sala VI |
| `--stone` | `#e2ddd4` | pietra (sala IV) |
| `--ink` | `#191512` | nero caffè, testo |
| `--ink-2` / `--muted` | `#3f3832` / `#625a51` | testo secondario, didascalie (contrasto ≥ 5,9:1 su wall) |
| `--dark` | `#181512` | sale buie (III, VIII, footer) |
| `--on-dark` / `--on-dark-2` | `#efe9df` / `#b9ae9f` | testo su buio (≥ 8:1) |
| `--bronze` / `--bronze-ink` / `--bronze-light` | `#a8794a` / `#855b30` / `#d2ad78` | dal logo: sala corrente nella pianta, numeri di sala, accenti (versione "ink" per il testo su chiaro) |
| miscele | Leonardo `#2b2a28`, Raffaello `#6a241d`, Michelangelo `#1e7fc4`, Donatello `#5f9e2a`, India `#8c2a5f` | unici accenti cromatici: swatch nelle didascalie, colonne, 270 punti |

Luce: ogni sala bianca ha un leggero gradiente radiale dall'alto (faro zenitale); le sale buie hanno coni di luce (`.cone`, `.light`, `.beam`).

## Tipografia
- **Instrument Serif** 400 (+ corsivo) — titoli e numeri di sala, interlinea 0.98, tracking −0.012em. Scala: h1 58→150 px, h2 44→96 px
  (`clamp`), titoli opera 46→88 px, lead 22→52 px.
- **Barlow** 400/500 — grotesk di matrice DIN (il sito ufficiale usa DIN Next): didascalie 13 px, eyebrow 12 px maiuscolo tracking 0.22em,
  CTA 13 px maiuscolo tracking 0.16em.
- Serviti in locale da `next/font/google` (solo subset latin).

## Griglia e spaziature
12 colonne, gutter `clamp(20px, 4.2vw, 72px)`, gap 24 px. Sale con padding verticale `header + 12vh` / `14vh`: enorme spazio negativo,
allineamenti rigorosi a sinistra, opere spesso su 7 colonne, testi su 4–5.

## Componenti
- **Pannello di sala** (`.panel`): numero in corsivo bronzo ("Sala II"), eyebrow, titolo, testo breve.
- **Didascalia museale** (`.label`): filetto superiore, titolo serif, materia/formato/data in grotesk, riga "CGI · rappresentazione"
  o "fotografia di prodotto ufficiale".
- **Opera su piedistallo** (`.ped`): piedistallo CSS 2.5D (top + front + glow), ombra a pavimento, packshot scontornato, faro;
  stato luce guidato da una variabile `--k`.
- **Opera inventariata** (`.work-card`): passe-partout bianco 9%, "Inv. NN · tecnica", titolo, prezzo, "Nello shop ↗".
- **Banco informazioni** (`.desk`): 3 colonne (Bookshop, Assistenza, Professionisti) con liste a filetto.
- **CTA**: `.btn` rettangolare a filo 1 px; `.btn.solid` pieno nero; nessun arrotondamento.

## Navigazione
- Header fisso con fondo pietra 94% (mai trasparente sul testo): logo ufficiale, "The Art of Coffee", "← Lab", **Shop ↗** sempre visibile.
- **Pianta della galleria** (desktop, in basso a sinistra): 8 rettangoli proporzionati alle sale, sala corrente illuminata in bronzo,
  click/Enter per spostarsi (`scrollToTarget`, gestisce i pin-spacer).
- **Mobile**: barra "Pianta · Sala corrente · Shop" (altezza 56 px, `bottom: 84px` per lasciare libero il badge Netlify), la pianta si
  apre a tutto schermo (dialog modale, Esc per chiudere, focus gestito) con elenco delle sale.

## Stile fotografico
Packshot ufficiali su bianco, scontornati per i piedistalli; mai ritoccati nei colori. CGI: white cube, cemento chiaro, un solo faro,
espresso con crema ambrata, camera lenta e simmetrica.

## Motion language
Lento, controllato, solenne: dolly-in (cornice → schermo intero), traslazioni lente, luci che si accendono (variabili CSS, opacità),
maschere radiali/inset. Ease `power1/2` o `cubic-bezier(.22,.61,.21,1)`, durate 1.2–1.8 s, scrub 0.4–0.6. Niente rimbalzi, niente elastic.
Prestazioni: solo transform/opacity/clip-path/variabili CSS; le rivelazioni usano classi CSS (`.rv`) o una sola variabile per contenitore
(`--p`), mai misure per elemento; le sale sotto la piega si allestiscono una per task (`lib/useGsap.ts`).

## Transizioni
Cornice→schermo (clip-path inset), varco (clip-path calcolato sul rettangolo della porta nell'immagine), sala orizzontale pinnata,
apertura vetrina (inset), cerchio di luce (clip-path circle).

## Iconografia
Solo frecce tipografiche (↗ esterno, → telefono/mail, ← Lab) nel serif; quadrati colore delle miscele; la pianta come icona.

## Mobile
Sequenza verticale 9:16 dedicata (720×1280), cornice dell'opera ridisegnata (larga, sotto il titolo), sala III a pannelli verticali
100vw, catalogo a 2 colonne con filtri a scorrimento orizzontale, target ≥ 44 px. `prefers-reduced-motion`: nessun pin, sequenza ferma
sul fotogramma della scultura, sala III impilata con luci accese, tutto il testo visibile.

## Loading e ingresso: token di movimento
| Elemento | Valori |
|---|---|
| Superfici | parete `--wall`; cono di luce `rgba(255,254,250)` (opacità 0,3 → 1 con `--pre`); alone della porta `--bronze-light` a 4 bande (alfa 0,9 / 0,32 / 0,15 / 0,07) |
| Pianta | stessa geometria di `PLAN` (`lib/data.ts`), scala `--K` 3,2 (mobile 2,25); sala accesa = `--bronze-light` 50 %, sala in accensione = `--bronze`; ritmo `--pre × 8,4` |
| Didascalia | numero di sala Instrument Serif corsivo `--bronze-ink` 22 px; nome 28–40 px; riga «Allestimento» Barlow 11 px maiuscolo 0,2em `--muted`; scorrimento 0,5 s `--ease-gallery` |
| Goccia | gradiente `#8a5f36 → #3b2a1c → #191512`, lunghezza ~100 px, `scale` guidata da `--pre`; caduta 0,46 s `power2.in`; schiacciamento 0,09 s; cerchio d'acqua ellittico 0,95 s `power2.out` |
| Porta | fenditura 0,4 s `expo.out` (altezza) + battente 0,42 s `power2.inOut`; crescita 0,95 s `expo.inOut`; clip-path `polygon(evenodd)` |
| Volo della pianta | 0,95 s `expo.inOut`, transform-origin 0 0 |
| Ingresso hero | stage 0,86 → 1 in 0,95 s `expo.inOut`; velo faretto 1,9 s `power1.inOut`; parole titolo 1,05 s `power4.out` stagger 0,09; didascalia a parete clip-path 1 s `power2.inOut`; header 0,9 s `power3.out` |
| Fili dell'opera | 1 px `--ink` 50 %, solo desktop; l'opera scende di 38 px in 1,3 s `power3.out` |
Vincolo: solo `transform`, `opacity`, `clip-path` e proprietà di pittura (fill-opacity via `--pre`); mai width/height/top/left.


> **Nota (30/11/2026):** il collegamento «← Lab» / «Coffee Cinematic Lab» citato sopra è stato rimosso da navigazione, menu e footer: dal portfolio si arriva ai siti, non viceversa. Il layout della testata è stato ricomposto senza quella voce.

## Effetti interattivi — «Visita guidata» (1/12/2026)
`components/Fx.tsx`, montato nel layout dopo i contenuti; parte con `onReveal`, quindi dopo il loading.
Un disco di bronzo segue il puntatore; sui comandi diventa un anello, davanti a un'opera del catalogo un cartellino «Vedi» da 84 px, e la cornice (`.work-card a.pic`) si inclina fino a 11°/8° verso chi guarda. Eventi delegati perché le opere cambiano con la sala. **Touch**: il disco pulsa nel punto toccato.
Regole: elementi decorativi `aria-hidden` con `pointer-events: none`, il cursore di sistema resta visibile; solo `transform`/`opacity` (o canvas); nessun effetto con `prefers-reduced-motion`.

## Audio d'ambiente — «Sala del museo» (2/12/2026)
`components/Sound.tsx`: aria ferma e un accordo sospeso (re maggiore con la nona, 5 voci, ognuna con un respiro diverso a 0,05–0,13 Hz); ogni 7–13 s due note che scendono.
Sintetizzato con Web Audio (nessun file, nessun costo di rete). Parte solo dal pulsante `.snd` (bordo destro, a metà altezza; 44×44 px, `aria-pressed`, etichetta «Attiva/Disattiva l'audio d'ambiente»), sfuma in 1,8 s, si spegne in 0,5 s e si sospende a scheda nascosta. Nessun avvio automatico.
