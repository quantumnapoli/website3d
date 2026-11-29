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
