# Italmoka — Design system «Born from Fire»

Indipendente dagli altri 9 siti del Lab: nessun componente visivo condiviso; solo il kit tecnico invisibile `@lab/kit`.

## Palette (`styles/globals.css :root`)
| Token | Hex | Uso |
|---|---|---|
| `--nero` | #070504 | fondo unico, "buio assoluto" |
| `--carbone` | #0f0a07 | pannelli (catalogo) |
| `--fumo` | #1a120d | riempimenti di testo outline |
| `--brace` | #ff6a1a | accento primario: CTA piena, miccia, indicatori |
| `--brace-2` | #ff8a3d | numeri di capitolo, etichette attive |
| `--oro` | #f2b66b | corsivi delle didone, link |
| `--fiamma` | #ffcf8f | stati hover/attivi, legni accesi |
| `--avorio` | #f3ebe0 | testo principale (contrasto ≈ 17:1 su nero) |
| `--cenere` | #b3a597 | testo secondario, label (≈ 8.5:1) |
| `--cenere-2` | #93867a | stati spenti (≈ 5.6:1) |
| `--verde` | #9aae6b | chicco crudo (progressione tostatura) |
Colori istituzionali del brand: non verificabili (RESEARCH §1) → nessun secondo accento di brand.
Fondo del capitolo 04 animato via `--roast-bg`: #141a0d → #1d1a0b → #1f1309 → #170c06 → #0b0604.

## Tipografia (next/font/google, servita in locale)
- **Bodoni Moda** 400/500 + corsivo — display didone ad altissimo contrasto: h1 `clamp(64px, 12.5vw, 210px)`, h2 `clamp(42px, 6.2vw, 104px)` / `.display--m clamp(36px, 4.6vw, 76px)`, line-height 0.88–1.02, tracking −0.02/−0.035em. Corsivo sempre in `--oro`.
- **Hanken Grotesk** 300/400/500/600 — testi (16–18px, lh 1.62) e label maiuscole 11–12px, tracking 0.18–0.34em.
- Wordmark: «ITALMOKA» in Bodoni Moda maiuscolo, tracking 0.34em (composizione tipografica del nome, non il logo ufficiale).

## Griglia e spaziature
- Gutter `--gut: clamp(20px, 5vw, 80px)`; contenuti a 2 colonne asimmetriche (1.15fr / 1fr) su desktop, colonna singola ≤ 900px.
- Ritmo verticale per capitoli narrativi: 18–20vh di padding; capitoli pinnati a tutta altezza (100svh).
- Nav alta 76px (64px mobile).

## Componenti
- **Nav quasi invisibile**: wordmark + sottotitolo; a destra «← Lab», «italmoka.com ↗» (desktop), bottone fiamma 52px che apre il **menu a tutto schermo** (rivelazione circolare `clip-path` dal bottone, Esc per chiudere, focus gestito).
- **CTA dock** «Contatta la torrefazione» fissa in basso (pill con brace pulsante); si ritira dove i contatti sono già in scena.
- **Beat** (hero): numero romano + frase in didone.
- **Wood row**: numero, nome in didone che si scalda (`--heat` → colore/text-shadow), nome latino corsivo, nota.
- **Step** (storia): punto-brace sulla miccia, quando / chi / testo.
- **Blend selector**: tablist accessibile (frecce) + pannello con barre Arabica/Robusta animate e luce che segue il puntatore.
- **Format card**: still CGI 4:5 con chip «CGI · formato, non packaging ufficiale», titolo, formato, testo, link ufficiale.
- **Path card** (A/B/C con lettera outline), **contatti grandi** in didone, **bottoni** pill (pieno brace / outline).
- **cgi-tag**: dicitura su ogni visual generato.

## Stile fotografico
CGI fotorealistico low-key: 85–97% nero, unica sorgente luminosa = braci/fiamma 2000–2200K, macro, fumo, scintille,
riflessi su ghisa e rame. Niente persone, niente testi, niente loghi.

## Motion language
Lento come un respiro del fuoco: scrub 0.35–0.6, ease `power3/power4.out`, durate 1.1–1.4s; dissolvenze **attraverso il nero**;
bagliori che crescono (`opacity` di gradienti radiali); solo `transform`/`opacity` (+ `clip-path` per il menu e le card).
Particelle di brace su canvas 2D (60 desktop / 22 mobile), ferme fuori schermo (IntersectionObserver), statiche con reduced-motion.
Grana pellicola statica (SVG turbulence) al 7%.

## Transizioni
Hero → Legna: fade to black a fine pin. Legna: la torcia si allarga (scale del raggio). Storia: miccia che brucia (`scaleY`).
Tostatura: pan orizzontale + viraggio cromatico. Catalogo: card che emergono con `clip-path inset`. Finale: iride + righe che salgono.

## Iconografia
Una sola icona disegnata: fiamma a tratto con nucleo pieno che "respira" (menu e favicon). Frecce tipografiche ↗ ←.

## Navigazione
Ancore ai 7 capitoli via menu, `scrollToTarget` (Lenis su desktop). Skip-link. Link al Lab sempre visibile (anche mobile).

## Layout mobile (progettato)
Sequenza verticale 9:16 dedicata (720×1280, 10 fps); beat più alti per non coprire il soggetto; capitolo legna non pinnato con
torcia guidata dallo scroll; tostatura con fascia ridotta; tab delle miscele come pill scrollabili; formati in carosello
`scroll-snap`; CTA finali a griglia 1+2; target ≥ 44–48px; reduced-motion: niente pin, sequenza ferma sull'ultimo fotogramma.
