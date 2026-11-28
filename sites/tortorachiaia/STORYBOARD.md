# Tortora Chiaia — BURGY TIMEZ · Storyboard

Concept (docs/CONCEPTS.md, riga 06): il sito è un **mixtape**. Lato A Chiaia, lato B Nazionale.
Un solo attore 3D attraversa la sequenza: il **vinile** con il burger come etichetta. Lo scroll è la mano
del DJ: avanti il disco gira a 33⅓, indietro lo "scratcha" (velocità angolare = 33⅓ + velocità di scroll,
che cambia segno). La stessa velocità fa invertire i marquee e separa i titoli in RGB (`--rgb`, effetto scratch).
La nav è una piastra a cassette: LATO A/B, contatore a tre cifre che gira con il nastro, traccia corrente.

Fonte dei fatti: home https://www.tortorachiaia.com/ e pagina menu https://www.tortorachiaia.com/menu-2/
(le pagine `/menu/` e `/menu-nazionale/` rimandano a restopulse.eu, non raggiungibile da qui; Instagram richiede
login; Glovo non raggiungibile). Nessun prezzo riportato (il menu può non essere aggiornato).

Palette (kit Elementor `post-7.css`): rosso `#BF2D3E` (primary), rosso scuro `#9C1926`, nero, menta `#62BDAA`
(accent), salmone `#F4A591`, giallo `#FFC144` (sezione Glovo, `post-10.css`), bianco. Texture carta ufficiale
`Texturelabs_Paper_208S.jpg` usata in overlay come sul sito (overlay 0.5).
Font: Barlow + Barlow Condensed (brand, Google Fonts) · Playball (brand, Google Fonts) · **Limelight** al posto di
**Broadway** (commerciale, self-hosted sul sito).

| # | Scena | Scroll | Cosa succede | Asset |
|---|---|---|---|---|
| 01 | **Drop the needle** `#drop` | 330vh sticky | Carta rossa ufficiale, logo SVG ufficiale + "Burgy Timez" *il mixtape*. Wow < 2 s: il vinile cade sul piatto (bounce), il braccio entra e si posa, marquee "Just go back and hit 'em up style". Scroll: la camera passa dal 3/4 alla vista zenitale (il braccio avanza verso il centro), poi si tuffa nell'etichetta-burger; flood rosso. | Three.js: vinile shader (solchi + riflesso anisotropo), etichetta canvas (burger top-down + testo circolare), piatto strobo, braccio cromato |
| 02 | **Pick your friends** `#spin` | 360vh sticky | Il braccio di un giradischi "spazza" lo schermo (maschera conica) e rivela il video: il burger gira sul piatto, dolly fino alla puntina (scrub). "Pick your friends, it's time to" char-split + "Burger & Co." in Playball che cade parola per parola. | `hero.mp4` (MAGI-2 k00→k01) |
| — | Marquee incrociati | overlap | Due nastri (menta/giallo) a X: "Feel so high, feel so satisfied", accelerano con lo scroll. | — |
| 03 | **Crate digging — I Consigli di Tortora** `#crate` | 720vh sticky | Scena 3D: cinque buste-copertina in fila nella cassetta. Per ogni traccia il disco esce dalla busta (etichetta = quel burger, gira), poi la busta si ribalta in avanti e si passa alla successiva. Sfondo a colore pieno = colore della busta (rosso, menta, giallo, nero, salmone). Scheda traccia A1-A5 con nome e descrizione dal menu, tracklist evidenziata. | `sleeve-1..5` (gpt_image_2_6_flare) come texture delle buste + etichette |
| 04 | **Smash** `#smash` | 320vh sticky | Una cassetta C-90 "TORTORA · LATO A": la sua finestrella è una maschera che si apre a tutto schermo sul video della pressa (scrub). "SMASH" a contorno cade e si schiaccia (squash & stretch) sul colpo, poi "Gonna let our burgy talk". | `smash.mp4` (MAGI-2 da k10) |
| 05 | **Componi il tuo panino** `#build` | 420vh sticky | Strappo diagonale dal basso, video scrubbato del panino che si apre negli strati. Mixer DJ a 4 canali (Scegli il pane / Carne / Formaggio / Contorno): i fader salgono con lo scroll e il display scorre le scelte del menu. | `build.mp4` (MAGI-2 k08→k09) |
| 06 | **B-sides** `#bsides` | flusso | Carta chiara: tre 45 giri (Polpettine, Patata Stick, Chips Fresca Olandese); il disco esce dalla busta in vista/hover, tilt 3D al puntatore. | `bside-1..3` |
| 07 | **Burgy Timez CHIAIA / NAZIONALE** `#timez` | 440vh sticky | Notte napoletana (video scrubbato). Il disco entra dal basso: lato A rosso "CHIAIA" con orari; a metà il disco si **gira** (flip 180°), la luce vira al menta, lato B "NAZIONALE" con orari. La nav passa da LATO A a LATO B. | `night.mp4` (MAGI-2 da k11), vinile 3D |
| 08 | **Tortora x Glovo** `#glovo` | flusso | Giallo `#FFC144`: marquee "All i gotta do is think a burger", testo delivery esclusivo, "GO ON GLOVO BRO/SIS". Immagine ufficiale logo su carta in parallax. | `official/logo-paper` |
| 09 | **Outro** `#outro` | 280vh sticky | Il giradischi torna: il braccio si alza e rientra, il disco rallenta fino a fermarsi ("fine del lato B"). "Pick your friends, it's time to — Burger & Co.", logo, CTA al sito ufficiale + Instagram, indirizzi. Concept-note. | vinile 3D, logo SVG |

## Testi del brand (fonte)

- Marquee: "Just go back and hit 'em up style", "Feel so high, feel so satisfied", "Gonna let our burgy talk",
  "All i gotta do is think a burger" — home
- "Pick your friends, it's time to" · "Burger & Co." — home
- "Burgy Timez CHIAIA / NAZIONALE" · "OGNI DAY A SATISFACTION:" + orari e chiusure estive — home
  (i due blocchi orari seguono l'ordine del titolo: primo = Chiaia, secondo = Nazionale)
- Indirizzi "Via Chiaia 183, 80132 Napoli NA" e "Via generale Francesco Pignatelli 6, 80143 Napoli NA" — home
- "MENU CHIAIA" / "MENU NAZIONALE" (link ufficiali `/menu/` e `/menu-nazionale/`) — home
- "Tortora x Glovo" · "Puoi ordinare il tuo Tortora’s Delivery solo con il nostro EXCLUSIVE partner GLOVO" ·
  "GO ON GLOVO BRO/SIS" — home
- "I Consigli di Tortora": SMaSHBACONTORTORA, Il Tortora, Porcosmash, Apocalypse Now, Americano con le
  descrizioni (accorciata solo quella de Il Tortora) — /menu-2/
- "Componi il tuo panino", "Scegli il pane" e le voci di pane/carne/formaggi/contorni — /menu-2/
- Polpettine (fritte, alla piastra, al tabasco, al bacon, al limone), Patata stick, Chips Fresca Olandese
  (limone e pepe nero, lime e pepe rosa…) — /menu-2/
- Testi miei (evocativi, non fattuali): "il mixtape", "Crate digging", "Il tuo remix", "Tre singoli da non saltare",
  "fine del lato B", "scroll = scratch".

## Asset Higgsfield

Riferimento caricato: texture carta ufficiale (`media_import_url`) per buste e B-sides. Il sito ufficiale non
pubblica foto di prodotto (solo logo, logo su carta, texture), quindi i prodotti seguono le descrizioni del menu.

Immagini `gpt_image_2_6_flare` (high, 2k): k00 burger sul giradischi · k01 puntina in primo piano · k02 burger
dall'alto (etichetta) · k03-k07 buste A1-A5 (carta colorata, flash) · k08 burger composto · k09 esploso · k10 pressa
smash · k11 vicolo di Napoli di notte · k12-k14 B-sides.
Video `magi_2` (1080p, audio off): hero 6 s (k00→k01) · build 6 s (k08→k09) · smash 5 s (k10) · night 6 s (k11).

## Fallback

- `prefers-reduced-motion`: niente smooth scroll, video fermi sul poster, maschere disattivate, marquee fermi.
- Senza WebGL (`.no-webgl`): canvas nascosto, foto statica in hero, le cinque buste diventano una griglia leggibile.
- Mobile: camera arretrata in base all'aspect, testi impilati, mixer orizzontale in basso, DPR limitato dal motore.
