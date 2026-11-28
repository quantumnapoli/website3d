# Rock Burger — LIVE ON STAGE · Storyboard

Concept (docs/CONCEPTS.md, riga 01): il burger è la rockstar di un concerto. Lo scroll è la scaletta:
sei "tracce" numerate nella nav (01–06), luci da palco, setlist scritta a pennarello come indice degli
ingredienti, esplosione e ricomposizione sul ritornello finale.

Prodotto simbolo: **AC/DC — Miglior Burger d'Italia** (Hall of Fame, "Signature"), verificato su
https://www.rockburger.it/menu (Hall of Fame Burgers). Foto ufficiale `AC_DC-2023-1.webp` usata come
`image_references` per tutti i keyframe Higgsfield.

Font: Bebas Neue (brand, Google Fonts) · Oswald (brand, Google Fonts) · Montserrat (al posto di Gotham,
commerciale) · Permanent Marker (al posto di Gorock Brush, commerciale). Colori audit: rosso `#e10916`,
giallo `#ffdb01`, nero `#000/#161616/#181818`, bianco. Logo ufficiale `media/brand/logo.webp`.

| # | Traccia (nav) | Scroll range | Cosa succede | Asset |
|---|---|---|---|---|
| 01 | **Lights down** — Reveal | `#intro`, 320vh, sticky | Palco al buio: logo ufficiale con strobo, fasci volumetrici 3D che si aprono a ventaglio e scintille (wow <2s). Scroll: il logo sale, le luci si accendono (brightness del video 0→1), video scrubbato in dolly-in sul burger, parole cinetiche LIVE / ON / STAGE ai lati, "Tu sali con noi.", chiusura a sipario (clip-path a fessura). | `hero.mp4` (MAGI-2, k0→k1), shader beams/haze/sparks |
| 02 | **The headliner** — Product | `#headliner`, 420vh, sticky | Dal nero entra l'AC/DC: titolo char-split che "sbatte" a tempo, premio, citazione Hall of Fame. Video scrubbato: il burger si scompone in strati (start/end frame). A esplosione completa i callout disegnano le linee verso ogni strato con gli ingredienti del menu. | `explode.mp4` (MAGI-2, k2→k3) |
| 03 | **Setlist** — Ingredients | `#setlist`, 720vh, sticky | Sipario rosso strappato che sale (wipe). Scena Three.js: burger procedurale esploso in 6 strati (lathe/cilindri deformati, texture canvas), la camera scende lungo lo stack; la traccia attiva della setlist a pennarello viene evidenziata e lo strato corrispondente "suona" (pulse a 112 BPM, spot che lo segue, granella che esplode). Equalizzatore a tempo. Uscita: camera in campo lungo + citazione sugli "strati come tracce di un album". | geometrie procedurali, `exploded.webp` (fallback no-WebGL) |
| 04 | **Backstage** — Craft | `#backstage`, 300vh, sticky + `#filiera` | Iride (clip-path circle) che si apre sul fuoco: video scrubbato della cottura, braci 3D che salgono sopra il video (screen blend). Tipografia cinetica parola per parola sulla citazione della cottura. Poi filiera (Besimauda, Langhe, farina Viva) con still Higgsfield in parallax. | `fire.mp4` (MAGI-2, k4), `endive.webp`, `cream.webp` |
| 05 | **The band** — Brand | `#band` (flood giallo), `#fame` (pin orizzontale GSAP), `#tour` | Cambio colore pieno: il giallo `#ffdb01` sale dal basso con bordo diagonale. "Storia di una Rock B(r)and", storia 2014, foto ufficiale "La Scelta di Ronnie", marquee che accelera con la velocità dello scroll. Hall of Fame: galleria orizzontale pinnata con foto ufficiali (AC/DC, Velvet Underground, Hall of Fame, Groopies, premio 2026), card con tilt 3D al puntatore. Tour: sedi come retro di una t-shirt da tour, foto ufficiale San Salvario, recensione. | foto ufficiali in `media/official/` |
| 06 | **Encore** — Finale | `#encore`, 460vh, sticky | Blackout. Gli strati 3D cadono e si ricompongono uno sull'altro sul "ritornello": WE / WILL / ROCK / YOU, ogni colpo = flash, scossa di camera, raffica di scintille, coriandoli. Poi l'iride si apre sul video del gran finale (pyro + coriandoli) scrubbato, logo ufficiale, "Hai già gustato il miglior Burger d'Italia?", CTA al sito ufficiale. Footer concept-note. | `encore.mp4` (MAGI-2, k7), confetti InstancedMesh |

## Testi del brand (fonte)

- "L'unica hamburgeria dall'animo Rock!" — /chi-siamo/ (marquee)
- "A Torino, Milano e Biella" — home
- "Tu sali con noi." — home (paragrafo storia)
- "Benvenuto nella Hall of Fame di Rock Burger: il punto del menù in cui ogni burger sale sul palco con il nome di una leggenda." — home, "I nostri burger"
- "AC/DC - Miglior Burger d'Italia" · "Vincitore Miglior Burger d'Italia! Pane nero artigianale, burger da 200gr di vitella piemontese, crema di formaggio Raschera DOP, insalata belga caramellata e sfumata al vino Nebbiolo Langhe, granella di nocciole Piemonte […] e bacon croccante" — /menu
- "Ogni Burger è studiato perché gli ingredienti siano equamente distribuiti e non ci sia un morso più speciale di un altro, proprio come per i cultori di una band con le tracce di un album." — /chi-siamo/
- "Ma le migliori materie prime non bastano, perché cuocere alla perfezione un hamburger è una vera e propria arte." + "…una cura maniacale per rendere ogni HAMBURGER INDIMENTICABILE, proprio come un riff della nostra band preferita!" — /chi-siamo/
- Besimauda, "VITELLA di PURA RAZZA PIEMONTESE", "territorio cuneese, LANGHE e Provincia Granda", "PANE ARTIGIANALE … farina Viva, macinata a pietra lavica", "formaggi DOP … caseifici e alpeggi locali" — /chi-siamo/
- "Storia di una Rock B(r)and", "we will rock you", "Per noi il rock non è un tema d'arredo. È come facciamo le cose.", "Rock Burger nasce nel 2014 dalla passione di Ronnie, Marlen e Melany: un piccolo locale di Torino trasformato in un tempio del rock." — home
- "Noi non serviamo hamburger! Noi cuciniamo vera musica per il palato!" — /chi-siamo/
- "La Scelta di Ronnie" — home
- Velvet Underground: "MIGLIOR PANINO D'ITALIA 2026! Pastrami di Punta di Petto di Black Angus, pane nero artigianale, cetrioli Bread & Butter, salsa Alabama White BBQ." — /menu
- Groopies: "Croccanti, tagliate a rondelle, cotte con la buccia e condite con sale aromatizzato, servite nell'immancabile teschio…" — home
- "Miglior Burger d'Italia e d'Europa 2026" · "Miglior Burger d'Italia 2025, 2024, 2023 e 2019 - 2° Miglior Burger d'Europa 2024" — home/chi-siamo
- Sedi e indirizzi (Torino Centro Via Roero di Cortanze 2C, San Salvario Via Claudio Luigi Berthollet 25f, Milano Via Privata Giuseppe Ugolini 3 "solo asporto e delivery", Biella, Food Truck) — /chi-siamo/ "dove trovarci"
- Recensione "Miglior posto dove mangiare hamburger a Torino. […]" — Federico, home "Dicono di noi"
- "Hai già gustato il miglior Burger d'Italia?" — home

## Asset Higgsfield

Keyframe `gpt_image_2_6_flare` (high, 2k, ref: foto ufficiale AC/DC [+ foto gruppo per k0/k7]):
k0 palco campo largo · k1 close-up palco · k2 burger composto su nero · k3 esploso su nero · k4 patty sulla
griglia con fiamme · k5 insalata belga caramellata al vino rosso · k6 crema con granella di nocciole · k7 finale
con pyro e coriandoli · k8 poster verticale 4:5 (thumb).

Video `magi_2` (1080p, audio off): hero 8s (k0→k1) · explode 6s (k2→k3) · fire 5s (k4) · encore 6s (k7).
