# Ciccia e Briciole — BRICIOLE · Storyboard

Concept (docs/CONCEPTS.md, riga 07): **BRICIOLE** — editoriale. Una scia di briciole guida il visitatore e si
ricompone nel burger. Firma 3D: un unico sistema di particelle (56 000 briciole su desktop, 20 000 su mobile)
che fa morphing tra forme: pioggia → nome → scia → burger fotografico → burger esploso → esplosione di briciole
→ "2015" → emblema ufficiale. Tipografia Bodoni-poster enorme, a contrasto con il nero e la carta.

Perché "briciole": sul sito ufficiale le **Briciole** sono le patatine della casa ("MENU BRICIOLE", "La nostra
variante alle classiche patatine…", e "Briciole" nella sezione Contorni del menu online) e "ciccia" è la carne.
Il nome del brand diventa la regia: la Ciccia (carne fresca, burger chiusi a mano) e le Briciole (chips).

## Font e colori

- Display: **Abril Fatface** (Google Fonts) al posto di *Bodoni Poster* (commerciale, usato nei titoli "100%" del sito).
- Etichette: **Jockey One** (font ufficiale del sito, su Google Fonts: "FIRENZE/SINCE 2015").
- Testo: **Barlow / Barlow Condensed** al posto di *DIN Next / DIN Neuzeit Grotesk* (commerciali).
- Corsivo editoriale: **Bodoni Moda** italic (citazioni). Belinda (script del logo) non viene imitato: c'è il logo vero.
- Colori audit: rosso `#df3131` (accento), rosso `#ef4135` (colore testo del tema Wix), rosso scuro `#9c2426`,
  nero `#151414`, carta `#f1f0ef`, bianco `#ffffff`. Nessun colore di sistema Wix (`#116dff`…).

## Architettura

- Pila di livelli fissi: `.backdrop` (fondi pieni: nero, carta con bordo "a briciola", rosso con colature) →
  `#gl` (canvas delle briciole) → `main` (testi, video opachi). I fondi cambiano con wipe; le briciole restano
  visibili sia sul nero sia sulla carta; i video coprono il canvas quando sono in scena.
- Particelle: `THREE.Points` + `ShaderMaterial`. Ogni forma è una coppia di `DataTexture` (posizione+taglia,
  colore+ombreggiatura) letta con `texelFetch(gl_VertexID)`; lo shader miscela forma A→B con stagger per
  particella, arco di turbolenza durante il viaggio, respiro idle e repulsione dal puntatore. Frammento: briciola
  irregolare (poligono rumoroso ruotato) con normale finta e luce key/rim. Burger: campionato dalle cutout dei
  keyframe Higgsfield, profondità ricostruita dalla silhouette (solido di rotazione) → la camera può orbitare.

## Scene

| # | Scena (id) | Scroll | Cosa succede | Asset |
|---|---|---|---|---|
| 01 | **Briciole** `#briciole` — Reveal + film | 560vh sticky (460vh mobile), nero | Wow < 2 s: migliaia di briciole piovono e compongono "Ciccia & Briciole". Scroll: il nome esplode, un iris si apre dal centro sul film `hero.mp4` scrubbato (bande cinema, zoom lento): una galassia di briciole si condensa nel pane, poi gli ingredienti atterrano uno dopo l'altro (insalata, pomodoro, burger, cheddar, bacon, anelli di cipolla) e il cappello chiude con uno sbuffo di briciole. A sinistra gli strati del menu ufficiale si accendono quando il loro ingrediente atterra, contatore 00→07. Finale: "Handcrafted burgers", l'iris si chiude e le briciole tornano scia: "segui le briciole". | particelle (testo canvas), `hero.mp4` (Happy Wan, 480p, 15 s) |
| 02 | **Rivoluzione** `#rivoluzione` — Brand | pin GSAP 240vh, carta | La carta sale dal basso con un bordo frastagliato da briciola. "LA NOSTRA RIVOLUZIONE?" in Bodoni enorme, poi "UN HAMBURGER!!" timbrato in rosso; la scia di briciole attraversa la pagina ai lati. Meta description del sito come manifesto. | — |
| 03 | **Ciccia** `#ciccia` — Product | 300vh sticky | Iris: un cerchio si apre sul video scrubbato della polpetta che sfrigola. "Ciccia" in outline che scorre, contatore "100%", "CARNE FRESCA", testi ufficiali sulla carne. | `ciccia.mp4` (MAGI-2, k2) |
| 04 | **Il burger** `#burger` — 3D | 440vh sticky, nero | Le briciole esplodono e si ricompongono nel Bacon Burger fotografico (particelle), la camera orbita; il burger si scompone a strati con le didascalie del menu ufficiale. Poi le briciole volano via e un iris rivela il panino vero composto (ultimo fotogramma, immagine ferma). "ORDINA IL NOSTRO HAMBURGER PIU' RICHIESTO — Bacon Burger". | `p-burger.webp`, `p-esploso.webp` (k0, k1), `img/bacon-end.jpg` |
| 05 | **Ingredienti** `#ingredienti` — Ingredients | flusso, carta | "Ingredienti FRESCHI", testo ufficiale; finestra-maschera che si allarga sul keyframe ingredienti; foto ufficiali (pomodori, hamburger freschi) in parallasse; badge "100% Handcrafted BURGERS". | `ingredienti` (k6), foto ufficiali |
| 06 | **Menu** `#menu` — Product index | flusso, carta | Indice editoriale: nomi dei burger in Bodoni enorme con ingredienti dal menu ufficiale; all'hover la foto ufficiale segue il cursore con skew (mobile: miniature). | 10 foto ufficiali del menu |
| 07 | **Chips** `#chips` — Briciole | 300vh sticky, nero | Wipe diagonale "a crepa" sul video della chip che si spezza; la parola BRICIOLE si frantuma lettera per lettera e le briciole WebGL esplodono dal centro in sincrono. Testo ufficiale sulle chips. | `chips.mp4` (MAGI-2, k3), foto ufficiale `chips` |
| 08 | **Counter** `#counter` — Experience | 260vh sticky, rosso | Il rosso cola dall'alto (bordo SVG a colature scrubbate). Citazione riportata sul sito: "I STILL EAT A BURGER AT A COUNTER WITH KETCHUP DRIPPING DOWN MY FACE." — Scarlett Johansson, parola per parola, sul video del ketchup. | `ketchup.mp4` (MAGI-2, k4) |
| 09 | **Firenze** `#firenze` — Brand | flusso, carta | Le briciole compongono "2015" dietro al titolo "FIRENZE / SINCE 2015". Collage di foto ufficiali del locale (tavolo con tovaglietta, sala con la libreria), indirizzo e orari dal sito. | foto ufficiali `tavolo`, `sala`, `bacon-locale` |
| 10 | **Finale** `#finale` | 200vh sticky, carta | Le briciole si ricompongono nell'emblema ufficiale, poi compare il logo vero. CTA "Ordina online" e link alle pagine ufficiali (Menu, All you can eat, Prenota), social, concept-note. | `brand/logo.webp` |

Transizioni: pioggia→nome (intro), sbriciolamento nome→scia, carta che sale con bordo a briciola (01→02),
iris circolare (02→03), esplosione di briciole e ricomposizione (03→04), particelle soffiate via sul video (04),
cambio pieno nero→carta con bordo frastagliato (04→05), crepa diagonale (06→07), colatura rossa (07→08),
carta che risale (08→09), morph 2015→emblema (09→10).

## Testi del brand (fonte: www.cicciaebriciole.com, verificati il 28/11/2026)

- "Ciccia e Briciole", "BURGER CORNER", "FIRENZE/SINCE 2015", "Best Burger In Town" — header di tutte le pagine
- "L'obiettivo di Ciccia e Briciole è quello di offrire qualcosa di alternativo: un hamburger. Niente di nuovo? Provate allora ad ordinarlo" — meta description home
- "LA NOSTRA RIVOLUZIONE? UN HAMBURGER!!" — home
- "100% CARNE FRESCA" · "I nostri Hamburger vengono preparati giornalmente con carne fresca e di ottima qualità." — home
- "La Nostre Carne è Fresca e di Prima Qualità. I Burger vengono chiusi a mano ogni giorno" — /menu (riportato fedelmente)
- "Handcrafted BURGERS" · "Ingredienti FRESCHI" · "La scelta degli ingredienti è frutto di un'attenta ricerca e di un faticoso studio per il loro migliore accostamento." — home
- "“I STILL EAT A BURGER AT A COUNTER WITH KETCHUP DRIPPING DOWN MY FACE.” Scarlett Johansson" — home
- "ORDINA IL NOSTRO HAMBURGER PIU' RICHIESTO" · "Bacon Burger" · "La freschezza della nostra carne incontra la bontà del bacon, del cheddar e la croccantezza dei nostri anelli di cipolla!" — home
- Bacon Burger: "pagnottina al sesamo, burger 150 gr, insalata, pomodoro, cheddar, bacon , anelli di cipolla fritta" — /menu
- "MENU BRICIOLE" · "La nostra variante alle classiche patatine che si trovano ovunque. Le nostre patatine CHIPS sono croccantissime!" — home
- Burger del menu e ingredienti (Classico, Cheeseburger, Fiorentino, King Burger, Il Moro, CIACCO, Special Ciccia e Briciole, USA BURGER, HULK Burger) — /menu e /online-ordering
- "Hai mai assaggiato la nostra variante Vegetariana?" · "Burger di Verdure miste, ricoperto da filante cheddar, completato con peperoni e cipolle alla piastra! Una Bomba!" — home
- "VIA PISTOIESE 152, FIRENZE 50145" · "ORARI : MARTEDì- DOMENICA 19.00- 23.30" · "INFO@CICCIAEBRICIOLE.COM" · "TEL: 055-318958" — home, "CONTATTI"
- Pagine: ORDINA ONLINE, ALL YOU CAN EAT, PRENOTA IL TUO TAVOLO, MENU — nav ufficiale
- Social: facebook.com/cicciaebriciole, instagram.com/cicciaebriciole, tiktok.com/@cicciaebriciole — footer home
- Nessun prezzo riportato (cambiano), nessun premio o dato non presente sul sito.

## Asset

Ufficiali (static.wixstatic.com, originali senza `/v1/fill`): emblema logo (180 px, upscale Higgsfield 2k e
scontorno PIL → `media/brand/logo.webp`, usato solo su carta), foto Bacon Burger (menu e home), chips, cestino di
Briciole, tavolo con tovaglietta, sala con la libreria (og), hamburger freschi, pomodori, 10 foto del menu.

Higgsfield `gpt_image_2_6_flare` (high, 2k), riferimenti = foto ufficiali Bacon Burger/chips/hamburger freschi:
k0 Bacon Burger su nero · k1 Bacon Burger esploso · k2 polpetta sulla piastra · k3 chips in caduta · k4 macro
ketchup · k5 poster editoriale 4:5 (thumb) · k6 ingredienti in volo. Upscale logo (bytedance, 2k).

Video `magi_2` (1080p, audio off): ciccia 6 s (k2) · chips 5 s (k3) · torre 6 s (k1→k0) · ketchup 5 s (k4).
`preview.mp4` = torre.

## Video della hero (17/12/2026)

`torre.mp4` (MAGI-2) è stato rimosso: a 1,83 s il burger già composto saltava a metà assemblaggio e si riempiva di nuovo.
Al suo posto `hero.mp4`, generato con **Happy Wan** (`happy_wan`, su richiesta del committente), 480p, 15 s, senza audio,
`end_image` = ultimo fotogramma reale del vecchio clip (Bacon Burger composto su nero). Piano sequenza: briciole →
pane → insalata → pomodoro → burger → cheddar → bacon → anelli → cappello, mai un passo indietro.
check-video: nessun taglio, nessun salto, nessuna dissolvenza; contact sheet controllato. 15 crediti.
Ricodificato all-intra (854 px, 3,1 MB) per lo scrub.
