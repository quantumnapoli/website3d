# Caffè Moreno · Napoli Energy — Design system

Token in `styles/globals.css` (`:root`).

## Palette

| Token | Valore | Uso |
|---|---|---|
| `--ink` | #07070C | fondo principale, "buio" |
| `--ink-2` | #101018 | superfici card |
| `--night` | #0B0C2A | blu notte delle buste Linea Bar (Processo, wipe 2) |
| `--navy` | #1B2263 | lastre card blu |
| `--red` | #D51422 | rosso MORENO (logo): wipe, lame, CTA, testo display ≥ 24 px |
| `--red-deep` | #A00B16 | kicker su carta |
| `--red-hi` | #FF4B56 | rosso per testo piccolo su nero (6,1:1) |
| `--paper` | #F3EFE8 | testo su scuro, bande chiare |
| `--crema` | #E7A157 | accento (formati, focus ring) |
| `--muted` | #A8AAB8 | testo secondario su nero (8:1) |

Contrasti verificati: bianco/rosso 5,3:1 · paper/ink 17:1 · red-hi/ink 6,1:1 · muted/ink 8:1. Lighthouse a11y 100.

## Tipografia

- **Display**: Anton (next/font, locale) — maiuscolo, interlinea 0.86, misure da `clamp(3rem, …, 19rem)`. Deformata dalla velocità (`[data-velo]` → skewY, marquee → skewX + scaleY).
- **Lettura**: Archivo variabile (asse `wdth`): corpo 16–19 px, 500/600; kicker in Archivo `wdth 75`, 700, tracking 0.18em, maiuscolo.
- Gerarchia: H1 unico (hero) → H2 display per sezione → H3 Anton 1.6–3.6 rem → paragrafi `lead` 1.1–1.6 rem.

## Griglia e spaziature

- Gutter `clamp(16px, 4vw, 64px)`; scala `--s-1…--s-10` (4 → 160 px).
- Composizioni asimmetriche: split 1.05/1, 0.9/1.1; split-screen 50/50 con taglio diagonale; card catalogo 25vw (desktop) / 78vw (mobile).
- `--cut` `clamp(48px, 9vw, 160px)`: profondità dei tagli diagonali (clip-path polygon) usata da bande, pilastri, sezioni.

## Componenti

- **Pill nav** (fissa in basso): logo · ← Lab · ticker (reagisce a direzione/velocità) · Menu · Shop (rosso). Barra di avanzamento rossa.
- **Menu a tutto schermo**: fondo rosso, voci Anton numerate, focus trap, Esc, CTA shop / sito ufficiale / Lab.
- **Marquee cinetico** `[data-marquee]` (rosso o nero), **band** (timeline), **stat**, **pillar**, **step** numerati, **cap** (capacità),
  **card prodotto** (lastra diagonale nel colore del pack + packshot ufficiale + 2 CTA), **split B2C/B2B**, **tag CGI** (pill nera).
- Bottoni: pill 48 px, maiuscolo 800; hover = skewX(-6deg) + inversione colore.

## Stile fotografico

- CGI: macro fotorealistico, nero assoluto, rim light rosso saturo + kicker blu cobalto, gocce sospese, grana pellicola. Sempre etichettato.
- Prodotto: solo foto ufficiali scontornate, con drop-shadow profonda su lastre colorate.
- Napoli: notte urbana contemporanea (basolato bagnato, scie di luce), mai cartolina.

## Motion language

- Easing: `expo.out`, `power4.in/out`, `expo.inOut` per i wipe. Durate 0.5–1.2 s; scrub 0.35–0.6 sui pin.
- Impulsi: lettere che esplodono (random x/y/rotazione/scala), parole a raffica (stagger 0.055), card inclinate dalla velocità.
- Transizioni: wipe diagonali a colore pieno (clip-path polygon), maschera circolare (cultura), split che si aprono.
- Solo `transform`/`opacity`/`clip-path`; niente backdrop-filter/mix-blend; ticker e loop fermi fuori schermo; misure cache (ResizeObserver).
- `prefers-reduced-motion`: nessun pin, sequenza ferma sul primo fotogramma (la goccia) sotto il titolo, contatori al valore finale, wipe statici.

### Token di movimento del loading e dell'ingresso

| Token | Valore | Uso |
|---|---|---|
| Impulso del liquido | ogni 12,5 % di `--pre`; `tilt = 4,5·(1−p) + 8·cos(15 t)·e^(−3,4 t)` | superficie inclinata della tazza che ondeggia a colpi |
| Colpo di fine caricamento | `scale 1.045` yoyo, 0,14 s `power4.out` | la parola piena «batte» |
| Lama | rossa 30 % · blu notte 11 % · sbalzo 26 % (mobile: 24 % · 9 % · 17 %, verticale) | uscita; 1,1 s `power2.inOut`, corsa 172 % della larghezza |
| Spinta del filo | `x +6vw` (mobile `y −5svh`), 0,9 s `power2.in` | il loading tagliato scivola via |
| Ingresso titolo | `expo.out` 0,95 s, stagger casuale 0,38 s; ENERGY +0,18 s; `skewX −10→0` 0,7 s | lettere che si riassemblano |
| Raffreddamento | colore `#D51422 → #FFF` 0,5 s `power2.out` | NAPOLI dal rosso del loading al bianco |
| Assestamento | `.hero__media` scale 1,2 → 1, 1,9 s `expo.out` | push-in inverso |
| Pillola | `y 130 → 0`, 0,95 s `expo.out` (+0,45 s); ticker `boost = 16` | entra da sotto, ticker a razzo |
| Vincoli | solo `transform`/`opacity`/`clip-path`/colore | niente layout animato (CLS) |

Strato `.pre` (z-index 300) sopra pillola (60), menu (70) e skip link (100). Stati: `data-intro="loading|reveal|done"`, `data-ph="loading|full"`.

## Iconografia

Solo frecce tipografiche (↗ uscita verso siti ufficiali, ↘ ancora interna, →) e trattini: coerente con la grafica "da insegna".

## Mobile

Sequenza verticale 9:16 dedicata (150 fotogrammi 720×1280), pin più corto, tick orizzontali sotto il logo, packshot ridimensionato;
catalogo con scroll-snap orizzontale nativo (touch), split impilati, menu a tutto schermo come controllo principale, target ≥ 44 px.


> **Nota (30/11/2026):** il collegamento «← Lab» / «Coffee Cinematic Lab» citato sopra è stato rimosso da navigazione, menu e footer: dal portfolio si arriva ai siti, non viceversa. Il layout della testata è stato ricomposto senza quella voce.
