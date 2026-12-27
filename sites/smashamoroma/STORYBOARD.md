# Smashamo — IMPACT · Storyboard

Concept (docs/CONCEPTS.md, riga 08): **IMPACT**. Il momento dello smash come esplosione: la pressa schiaccia la
polpetta sulla piastra rovente. Tutto il sito è costruito attorno a quell'impatto: prima la tensione, poi il colpo
(onda d'urto, scintille, grasso che sfrigola), poi le conseguenze (crosticina, formaggio, il panino, il locale).
Lo sfondo passa dal nero della piastra al **rosso fuoco** del locale. Diverso da Smash Tag (riga 10: storia/pellicola):
qui niente nostalgia, solo energia, pressione, fuoco e i fulmini gialli della grafica ufficiale.

Prodotto simbolo: lo smash burger con cheddar fuso della gallery ufficiale (`1775040260058-…png`, usata come
`image_references` per il keyframe finale). Logo ufficiale: badge circolare `logo-pv9SbHxP4levMwiG.png` (PNG
trasparente 687×653, il più grande disponibile) → `media/brand/logo.png`.

Font: **Oswald** (font del sito ufficiale, Google Fonts) per titoli e kinetic type · **Poppins** (usato dal sito
ufficiale) per i testi · **Playfair Display Italic** (Google Fonts) al posto del serif corsivo dei poster
"Giro d'Italia" (font non dichiarato). Colori campionati dalla grafica ufficiale e dal CSS del sito:
rosso fuoco `#de0012` (sfondi grafici ufficiali), rosso brace `#a8271b`, giallo fulmine `#fdb81b`, crema `#f0d9a3`,
nero piastra `#0b0706`.

| # | Scena (id) | Scroll | Cosa succede | Asset |
|---|---|---|---|---|
| 0 | Loader | — | Nero, badge del logo che "pulsa" come sotto pressione, barra-calore, "Scaldiamo la piastra". | logo |
| 1 | **Hero** `#hero` | pin +120% | WOW entro 2 s: il wordmark SMASHAMO cade dall'alto e si schianta (squash & stretch), all'impatto onda d'urto shader che distorce il video, scintille GPU, scossa. Video Higgsfield in WebGL (shader: heat haze, aberrazione, onda d'urto) scrubbato: dolly-in sulla polpetta sotto la pressa. Scrollando il wordmark viene "schiacciato" (scaleY→0.18). Click ovunque = mini smash (onda + scintille dove clicchi). | `hero.mp4` (MAGI-2 k0→k1) |
| 2 | **Smash** `#smash` | pin +300% | Video chiave scrubbato con tempo non lineare: lo scroll rallenta l'avvicinamento (conto alla rovescia 3·2·1 cinetico, vignetta che stringe), impatto al 42% → "SMASH!" esplode, flash rosso, onda d'urto, raffica di scintille, scossa camera. Poi la pressa risale e la polpetta sfrigola: "Da smashamo, ogni morso è un'esplosione di gusto!". Uscita: il video "brucia" (dissolvenza a bordo incandescente, noise shader) sulla scena 3D. | `smash.mp4` (MAGI-2 k1→k2) |
| 3 | **Anatomia** `#anatomia` | pin +340% | Scena Three.js: piastra (texture generata), polpetta (sfera con texture carne cruda) e pressa d'acciaio (env map procedurale). 01 La polpetta (orbita) · 02 Lo smash: la pressa scende, la sfera si deforma nel disco con bordi a pizzo (morph target), anello d'urto sulla piastra, scintille e grasso, lo sfondo passa dal nero al rosso fuoco · 03 La crosticina: la doratura avanza dai bordi verso il centro (shader che mescola carne cruda → crosta generata), goccioline che sfrigolano, fumo · 04 Il flip: il disco vola, ruota e atterra mostrando la crosta; camera dall'alto e zoom-through dentro la crosta. | `tex/raw.jpg`, `tex/patty.webp`, `tex/griddle.jpg` (gpt_image_2_6_flare) |
| 4 | **Fusione** `#fusione` | pin +240% | Maschera organica che si apre dalla crosta: video scrubbato del cheddar che cade e fonde. Kinetic type parola per parola: "L'attitudine è americana, il cuore è tutto italiano." Uscita: fulmini gialli SVG disegnati sullo schermo, la scena si spacca lungo la crepa e il rosso fuoco entra. | `cheese.mp4` (MAGI-2 k2→k3) |
| 5 | **Smash Menu** `#menu` | pin orizzontale | Rosso fuoco con la texture a crepe ufficiale. Marquee cinetici (velocità e skew legati allo scroll) con i nomi del menu ufficiale; binario orizzontale pinnato con le foto ufficiali dei burger e dei fritti su cartoncino crema (multiply), ogni carta "atterra" con squash. Nota gluten free. | foto ufficiali gallery |
| 6 | **Giro d'Italia** `#giro` | pin +6 step | Mazzo di poster ufficiali: a ogni step il poster della regione successiva si schianta sul mazzo (impatto, scossa, polvere di scintille), a fianco nome e ingredienti verificati. Chiude il K Smash. | poster ufficiali `/i-nostri-progetti` |
| 7 | **Il locale** `#locale` | normale | Crema "pop": foto ufficiale del locale (murale STAY HUNGRY STAY SMASHED) con tilt al puntatore, testi Chi siamo, recensioni dal sito ufficiale come adesivi, marquee DAJE DE GUSTO reattivo. Bordo inferiore a crepa. | foto ufficiale locale |
| 8 | **Colpo di fulmine** `#finale` | pin +220% | Video finale scrubbato in WebGL con flash da fulmine nello shader: "Più che un burger, un colpo di fulmine." → "Sei pronto a innamorarti?" → indirizzo, orari, CTA al sito ufficiale + social. Footer concept-note. | `finale.mp4` (MAGI-2 da k4) |

Transizioni (nessun fade semplice): schianto tipografico → onda d'urto · burn-through noise (video → 3D) · zoom-through
nella crosta + maschera organica · crepa a fulmine che spacca lo schermo (fusione → menu) · cambio pieno nero/rosso/crema ·
poster che si schiantano · bordo a crepa (locale → finale).

Fallback: `prefers-reduced-motion` → niente slam/scossa/flash, video fermi su un fotogramma; senza WebGL → poster statici
nelle sezioni video/3D (`.no-webgl`); mobile → meno particelle, DPR limitato, layout a colonna.

## Testi del brand (fonte: smashamoroma.it, verificati il 28/11/2026)

- "SMASHAMO - DAJE DE GUSTO" (H1 home) · "Smash it real - Daje de gusto" (/menu) · "SMASHAMO: DAJE DE GUSTO" (/chi-siamo)
- "Lo Smash Burger che parla italiano." · "Abbiamo preso il meglio della tradizione USA e lo abbiamo condito con la qualità artigianale di casa nostra." · "Ogni morso è una scoperta, ogni ingrediente è una scelta." · "Sei pronto a innamorarti?" — home
- "Da smashamo, ogni morso è un'esplosione di gusto!" · "Smash burgers — Ingredienti freschi e combinazioni pazze per un sapore che spacca." · "Street vibes — Identità forte, carattere street e anima pop." — home, "I nostri burgers"
- "PIÙ CHE UN BURGER, UN COLPO DI FULMINE" — testo dell'immagine hero ufficiale della home
- "il nuovo locale rosso fuoco", "burger succosi e divertenti, perfetti per chi ama sapori intensi e un'atmosfera giovane" — meta description home
- "Dimentica le solite regole del fast food." · "Smashamo è il laboratorio dove l'energia della cultura urbana si fonde con l'eccellenza della cucina italiana." · "L'attitudine è americana, il cuore è tutto italiano." · "Dalla crosticina perfetta dei nostri Smash Burger alle selezioni gourmet più audaci, qui la sostanza incontra la qualità assoluta. Non ci accontentiamo del solito panino: usiamo solo materie prime d'eccellenza per garantirti un'esplosione di sapore in ogni morso." — /chi-siamo
- "SMASH MENU": Cheese Burger, Bacon Burger, Double Cheese B.B., Pork Burgers, Pollo Burger, Smash Kids, Nutella Bun, Fish Burger, Vegetariano, Casa Mia; Fritti: Stick di pollo, Pulled Pork Meatballs, Polpette di melanzane · "*Tutti i menù possono essere Gluten Free" — /menu (immagine menu ufficiale + testo). Prezzi non riportati.
- Giro d'Italia: testo introduttivo e schede Il Siculo, Calabresella mia, L'arrosticino, Il Pugliese, Il Toscano, Il Campano con ingredienti; "L'Arte del Kimchi incontra lo Smash Burger", K Smash, kimchi home-made fermentato 48 ore — /i-nostri-progetti
- Recensioni (Leonardo, Francesco, Martina) — home, "Cosa dicono di smashamo"
- "Il nostro smash burger è pronto a infiammare il quartiere con sapori esplosivi e un'atmosfera da urlo." · Via Seggiano 37, Roma 00139 · orari — /contatti
- Murale "STAY HUNGRY STAY SMASHED" — visibile nella foto ufficiale del locale (home)
- Social: instagram.com/smashamoroma, tiktok.com/@smashamo.roma — footer ufficiale

## Asset Higgsfield

Immagini `gpt_image_2_6_flare` (high, 2k): k0 polpetta sotto la pressa (16:9) · k1 pressa a un passo dall'impatto ·
k2 polpetta schiacciata con bordi a pizzo e grasso che schizza · k3 patty girata con cheddar che fonde · k4 burger
ufficiale (ref) su rosso fuoco con fulmini gialli (ref hero ufficiale) · k5 impatto verticale 4:5 (thumb) ·
k6 patty dall'alto su nero (texture 3D) · k7 carne macinata (texture 3D) · k8 superficie piastra (texture 3D).

Video `magi_2` (1080p, audio off): hero 6 s (k0→k1) · smash 7 s (k1→k2, impatto a 0,62 s) · cheese 6 s (k2→k3) ·
finale 6 s (k4). Preview: smash 0,2–4,4 s a 720p.


## Correzione 22/12/2026: un solo smash

Prima la pressa colpiva due volte (video `#smash`, poi di nuovo nell'anatomia 3D con la polpetta cruda): sembrava che il sito ripartisse. Ora l'anatomia comincia dalla polpetta già schiacciata, come finisce il video (`ANAT_P0` in `main.js`), e ha solo due capitoli: 01 La crosticina, 02 Il flip.
