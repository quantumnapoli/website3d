# Design system «Velluto» — Moka Extra · The Velvet Experience

Implementazione: `styles/globals.css` (custom properties su `:root`), componenti in `components/`.

## Palette (dal marchio → velluti profondi + crema/oro tenue, niente nero piatto)

| Token | Hex | Origine / uso |
|---|---|---|
| `--v-950` | `#160709` | fondo base (prugna-cacao, non nero) |
| `--v-900` / `--v-850` / `--v-800` | `#1f0a0e` / `#2a0d13` / `#3a1019` | superfici di sezione, card |
| `--oxblood` | `#5a1522` | velluto principale, atto III |
| `--crimson` | `#9c2d38` | selezione, pieghe del sipario |
| `--label` | `#d4463b` | rosso dell'etichetta Velvet (punti colore) |
| `--saffron` | `#e3a82b` | giallo del logo (accento Extra Blend) |
| `--gold` | `#d9b26e` | oro tenue: titoli in corsivo, numeri romani, CTA |
| `--cream` / `--cream-2` / `--cream-3` | `#f3e8d6` / `#d8cbb6` / `#b7a993` | testo, testo secondario, note |
| `--cocoa-2` | `#3b2418` | bruno delle stelle del logo (atto II) |

Contrasto: crema su `--v-950` ≈ 16:1; `--cream-2` ≈ 11:1; `--gold` ≈ 9:1; testo scuro `#24110b` sui bottoni oro ≈ 9:1.

## Tipografia

- **Bodoni Moda** (didone, come l'Abril Fatface del sito ufficiale) — display e corsivi espressivi. Scale: `.display-xl`
  clamp(3rem, 9vw, 9.5rem) / `.display-l` clamp(2.4rem, 5.6vw, 5.8rem) / `.display-m` clamp(1.9rem, 3.2vw, 3.3rem); line-height 0.92–1.04.
  La parola "accarezzata" va in `<em>` oro.
- **Montserrat 300/400/500** (font del sito ufficiale) — testi 16 px / 1.8; kicker 0.7rem, maiuscolo, tracking 0.32em, oro.
- Elementi da rivista: capolettera (`.dropcap`, Bodoni corsivo 4.4em oro), numeri romani (capitoli, look, atti, beat), folio
  («Arezzo, MCMLXXXIII»), citazioni con filetto oro e `cite` in maiuscoletto.

## Griglia e spaziature

- Contenitore `--max: 1440px`, gutter `clamp(16px, 4vw, 64px)` (16 px su mobile).
- Composizioni a 2 colonne asimmetriche (5/7, 6/5) con colonne di testo strette (max 46–52ch).
- Ritmo verticale delle sezioni: `clamp(110px, 16vh, 200px)` sopra, `clamp(80px, 12vh, 160px)` sotto.
- Griglie a filetto (accessori, acquista): `gap: 1px` su fondo `--line` = filetti oro al 28%.

## Componenti

- **Nav**: monogramma (logo ufficiale) centrato 62 px; voci minime ai lati in maiuscoletto spaziato; CTA «E-shop ↗» a pillola oro
  sempre visibile; link «← Coffee Lab». Sotto i 1100 px: «Menu» → **sipario di velluto** a tutto schermo (pannello che scende
  con `transform`, orlo ondulato SVG, voci con numeri romani, CTA prodotti e link al Lab), Esc per chiudere, focus gestito.
- **Bottoni**: `.btn-gold` (pieno), `.btn-ghost` (filetto), `.link-u` (sottolineatura che si ritira), `.formats` (pillole 44 px).
- **Etichette**: `.cgi-tag` «CGI · rappresentazione», `.photo-tag` «Fotografia · mokaextra.it».
- **Look** della collezione: arco (border-radius 999px in alto) con drappo CGI, packshot ufficiale scontornato, ombra ellittica
  morbida, numero romano oro.
- **Indicatore di capitolo** fisso in basso a sinistra (desktop): numero romano + nome della sezione.

## Stile fotografico

- CGI: velluto oxblood/zafferano/cacao, luce radente calda da sinistra, ombre prugna, macro 100 mm, profondità di campo ridotta,
  composizione centrata. Nessuna persona, nessun testo inventato.
- Foto ufficiali: usate come "documento" (etichetta fotografica), in cornici ad arco o rettangolari, mai ritoccate.
- Packshot: foto ufficiali scontornate (remove_background Higgsfield; timbro grafico web rimosso dai sacchetti), mai rigenerati.

## Motion language

- **Lentissimo e morbido**: `sine.inOut` per lo scrub, `expo.out` 1.6–1.8 s per le entrate, transizioni CSS 0.8–1.4 s con
  `cubic-bezier(0.22,0.61,0.36,1)`. Nessuno scatto, nessun rimbalzo.
- **Drappeggi**: maschera `clip-path: polygon()` a 21 punti con onda sinusoidale che scende (solo elementi medi: foto atelier).
  Per i grandi solo `transform` (sipario del menu, atti del rituale, teli del finale, galleria orizzontale).
- **Affondare nel tessuto**: immagini che passano da `scale 1.2` a `1` con deriva verticale scrubbata.
- Hero: scrub 0.8 (desktop) / 0.4 (mobile); beat con entrata `expo.out` e uscita `sine`.
- Lenis (lerp 0.1) solo desktop; `gsap.matchMedia()` separa desktop / mobile / reduced-motion.

## Transizioni tra scene

Sfumature di fondo tra i toni di velluto (950 → 900 → 850), orli ondulati sugli atti del rituale, pin orizzontale del lookbook,
sipario finale. Nessun wipe a colore pieno su grandi superfici.

## Iconografia

Solo tipografica: frecce `↗` per i link esterni, `←` per il Lab, numeri romani, punti colore (verde Bio, rosso Velvet, zafferano
Extra Blend). Nessuna icon-font.

## Layout mobile (progettato)

- Hero: sequenza **verticale 9:16 dedicata** (generata in 9:16, non crop), titolo in alto, beat in basso, pin +320%.
- Menu a sipario, CTA shop in alto a destra, target ≥ 44 px.
- Lookbook: da galleria orizzontale a impaginato verticale con parallax e video scrubbato.
- Collezione: look a colonna singola; accessori a 2 colonne.
- Rituale: atti impilati con orli ondulati (niente pin).
- Finale: teli più stretti, CTA impilate.
- `prefers-reduced-motion`: niente pin né scrub, sequenza ferma sul fotogramma finale con il packshot, testi tutti visibili.

## Motion: loading «Sipario» e ingresso (token)

| Token | Valore | Uso |
|---|---|---|
| `--velvet-pleats` | `repeating-linear-gradient(90deg, #2c0b12 … #22080d 8vw)` | pieghe condivise da `.drape` (finale) e `.pre-cloth` (loading) |
| Filo d'oro | gradiente `#b8955a → #f3dca6 → #d9b26e → #fff2d2 → #b8955a`, tratto 1,5–2,1, ombra `rgba(8,2,3,.62)` sfalsata di (1,6; 2,4) | monogramma del loading; anello della nav (`--gold`, 1 px, 70 %) |
| Finestre del filo | disco 0–.34 · ovale .34–.58 · punto filza .58–.78 · stelle .78–.85 / .85–.92 / .92–.99 (frazioni di `--pre`) | progresso → disegno |
| Riflessi | 2 fasce skewX(−16°), 5,2 s e 7,4 s, `cubic-bezier(.45,0,.35,1)`, alpha ≤ .15 | loading; stessa fascia, 2,1 s, nell'ingresso |
| Ante | 1,45 s `power2.inOut`, `xPercent ∓100`, `scaleX .7` | uscita |
| Camera | `scale 1.13 → 1`, `expo.out` 2,4 s | ingresso hero |
| Titolo | maschera `linear-gradient(100deg)` 0 → 150 %, `power2.inOut` 2,0 s, sfalsata 0,35 s | ingresso hero |
| Regola | solo `transform`, `opacity`, `clip-path`, tratto SVG e maschera (pittura); mai width/height/top/left/font-size | CLS |


> **Nota (30/11/2026):** il collegamento «← Lab» / «Coffee Cinematic Lab» citato sopra è stato rimosso da navigazione, menu e footer: dal portfolio si arriva ai siti, non viceversa. Il layout della testata è stato ricomposto senza quella voce.

## Effetti interattivi — «Carezza sul velluto» (1/12/2026)
`components/Fx.tsx`, montato nel layout dopo i contenuti; parte con `onReveal`, quindi dopo il loading.
Due riflessi senza blend-mode seguono il puntatore: uno cremisi largo (1,5 s di ritardo) e uno d'oro stretto (0,5 s) che si stira nella direzione del gesto. Su touch i riflessi vagano da soli (solo CSS, 17–26 s). Filo di luce che attraversa i `.btn-gold` al passaggio.
Regole: elementi decorativi `aria-hidden` con `pointer-events: none`, il cursore di sistema resta visibile; solo `transform`/`opacity` (o canvas); nessun effetto con `prefers-reduced-motion`.

## Audio d'ambiente — «Velluto» (2/12/2026)
`components/Sound.tsx`: accordo grave (fa minore con la nona, onde triangolari) dietro un filtro che respira a 0,07 Hz; ogni 7–14 s una carezza (fruscio in banda che cresce e si spegne in 3 s).
Sintetizzato con Web Audio (nessun file, nessun costo di rete). Parte solo dal pulsante `.snd` (bordo sinistro su desktop (a destra ci sono i numeri romani), bordo destro sotto i 900 px; 44×44 px, `aria-pressed`, etichetta «Attiva/Disattiva l'audio d'ambiente»), sfuma in 1,8 s, si spegne in 0,5 s e si sospende a scheda nascosta. Nessun avvio automatico.
