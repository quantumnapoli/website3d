# Skassapanza — THE INFINITE BUILDER · Storyboard

Concept (docs/CONCEPTS.md, riga 02): lo scroll costruisce il burger strato per strato e il contatore delle
combinazioni gira come una slot machine. Gli ingredienti cadono dall'alto e atterrano con un rimbalzo fisico
simulato, lo stack cresce, il finale è un mini builder interattivo. Il tono è quello del brand: giocoso,
"zozzo", pop. Il sito ufficiale stesso usa un logo animato (GIF) in cui il burger si compone strato per
strato: la regia ne è l'estensione cinematografica.

Palette (audit): blu `#003388` (dominante, fondale di tutte le foto generate), giallo `#fcbf00` (bun del logo,
accenti), ciano `#00c6ff` (rim light, dettagli), nero `#111`/`#1e1e1e` (footer e sale del sito), bianco.
Font: **Montserrat** 600/800/900 (brand, Google Fonts) · **Quicksand** 600/700 (brand, Google Fonts) ·
**Nanum Brush Script** al posto di **Brink** (Tugcu Co., commerciale: pennello condensato a mano).
Logo: `media/brand/logo-hd.png` (estratto dall'ultimo fotogramma della GIF ufficiale `Logo_skassa.gif`,
600×600, nero reso trasparente senza ridisegnare) · `media/brand/logo.png` (logolight.png ufficiale).

| # | Scena (id) | Scroll | Cosa succede | Asset |
|---|---|---|---|---|
| 01 | **Jackpot** `#hero` | 240vh, sticky | Fondo blu. Slot machine 3D (Three.js): 4 rulli a pannelli con le icone ufficiali del "Componi il tuo hamburger" (cinghiale/canguro/cervo · pane cereali/gluten free/olive · peperoncini/cipolla/broccoli · avocado/messicano/bbq). Al load girano e si fermano uno dopo l'altro con overshoot sulla payline: 40 · 18 · 50 · 19 (wow < 2 s), flash giallo, il logo "salta" fuori. Titolo pennello "Componi il tuo Hamburger!" / "Be your chef!". Lo scroll fa ripartire i rulli (velocità = velocità di scroll), la camera entra nella payline. Uscita: **wipe a strisce gialle** come le fasce del bun del logo. | icone ufficiali, logo |
| 02 | **Fallo come vuoi** `#drop` | 340vh, sticky | Le strisce si ritirano sul video: gli strati sospesi cadono e si impilano (scrub del currentTime). Le parole FALLO / COME / VUOI cadono dall'alto e atterrano con rimbalzo una sull'altra come ingredienti; a burger chiuso: "ma mangialo con le mani". | `drop.mp4` (MAGI-2 da k0) |
| 03 | **Strato per strato** `#build` | 760vh, sticky | Cuore del concept. Scena 3D: 8 strati fotografici (ritagli Higgsfield su trasparente) cadono con gravità, rimbalzo e squash & stretch; ombra di contatto, briciole, camera che sale (crane) seguendo lo stack e luce che cambia colore a ogni passo. A sinistra il passo del menu ufficiale (Scegli il pane → la carne → la base → gli extra → le salse) con una **slot verticale** che scorre le voci vere del menu e si ferma su quella scelta; a destra il contatore 18 / 40 / 3 / 50 / 19; in basso il contatore "combinazioni" a rulli che accelera e atterra su IMPRONUNCIABILE. | `media/layers/*.webp` |
| 04 | **Tieni tutto?** `#base` | 280vh, sticky | Transizione: **colata di cheddar** (SVG a gocce) che scende e copre lo schermo, poi si apre sul macro del cheddar che fonde (scrub). Insalata, pomodoro e cheddar ufficiali (ritagli del sito) entrano con parallax al puntatore. Patatine comprese. | `cheddar.mp4`, `official/insalata/pom/cheddar/patatine` |
| 05 | **Cesca della Skassapanza** `#cesca` | 420vh, sticky | Nero seppia. Il dipinto ufficiale nella cornice dorata, la storia del nome in 4 battute (1518, "Mangia che ti Passa", la pancia scassata), marquee MANGIA CHE TI PASSA. Uscita **zoom-through** nel quadro. | `official/cesca.webp` |
| 06 | **Il Muro della Fame** `#muro` | 380vh, sticky | Crane verticale scrubbato lungo una torre di burger; cronometro 20:00 → 00:00 legato allo scroll; REQUISITI / SVOLGIMENTO / PREMI. Foto ufficiale del panino del Muro (1,5 kg). | `tower.mp4` (MAGI-2 k3→k4), `official/muro.webp` |
| 07 | **Il nostro store** `#store` | pin orizzontale | Galleria orizzontale pinnata: foto ufficiali della tavolata e della sala di via Paoli, storia del gruppo (2015 → SkassaSmash → Spillo → Tommy's Pizza), sedi dalla bio ufficiale, contatti. Card con tilt al puntatore. | `official/*.webp` |
| 08 | **Be your chef** `#finale` | 100vh + `#outro` 260vh | Mini builder interattivo: lo stesso stack 3D torna, click sui rulli Pane / Carne / Extra / Salsa → lo strato vola via e il nuovo cade con rimbalzo, contatore della combinazione. Poi il video delle mani (scrub) con "Fallo come vuoi ma mangialo con le mani" e CTA al sito ufficiale. Footer concept-note. | `hands.mp4`, layers |

Fallback: no-WebGL → immagine `exploded.webp` al posto dello stack, rulli statici in DOM; reduced-motion → niente
smooth scroll, video fermi sul poster, strati già impilati senza fisica; mobile → DPR ridotto, meno particelle,
layout a colonna.

## Testi del brand (fonte: skassapanza.it, verificati il 28/11/2026)

- "Componi il tuo Hamburger! Be your chef!" · "Proponiamo un numero impronunciabile di combinazioni per comporre il tuo Hamburger." — meta description home
- "L'Hamburgeria che ha RIVOLUZIONATO gli stereotipi sociali!!" · "COMPONI IL TUO HAMBURGER" · "Sentiti libero di poter scegliere per te fra:" · contatori 40 Tipi di Carne, 18 Tipi di Pane, 50 Ingredienti extra, 19 Tipi di salse — home
- "FALLO COME VUOI · MA MANGIALO CON LE MANI" — logo ufficiale; "Fallo come vuoi ma mangialo con le mani" — bio Instagram riportata in home e news "Hamburger per tutte le stagioni"
- Passi "Scegli la carne / il pane / la base / gli ingredienti extra / le salse", "Scegli la COTTURA e la TAGLIA del tuo hamburger! SINGOLO – DOPPIO – TRIPLO", "Tutti i nostri hamburger hanno le patatine COMPRESE!", "TIENI TUTTO? Tutti i nostri hamburger escono con INSALATA, POMODORO, CHEDDAR FUSO", voci di pane/carni/extra/salse — /menu-skassapanza-torino-new/
- "oltre 40 tipi di carni, 18 tipi di pane, oltre 50 Ingredienti Extra e ben 19 salse", "sei tu a decidere come comporre il tuo hamburger, a farlo grande quanto vuoi", storia della Contessa Cesca della Skassapanza (1518, Francesca Della Mangia, Duca Passa, "Mangia che ti Passa", "pancia scassata", "se vieni da Skassapanza ne devi uscire con la pancia skassata", Vito ed Enzo) — /storia-del-nome/
- "SKASSAPANZA È L'UNICA HAMBURGERIA IN ITALIA CHE TI DÀ LA POSSIBILITÀ DI CREARE COMPOSIZIONI ILLIMITATE PER IL TUO PANINO", "Il gruppo Skassapanza nasce a Torino nel 2015…", settembre 2015, SkassaSmash 2024, Spillo 2025, Tommy's Pizza 2026, Via Pasquale Paoli 54/A — /torino/
- Il Muro della Fame: requisiti, svolgimento ("Dovrai finire il MAXI panino entro Venti Minuti!"), premi — home e /torino/
- "📍Torino (x2) 📍Chivasso 📍Vinovo 📍Asti" — bio Instagram ufficiale riportata in home
- Contatti: Via Pasquale Paoli 54/A – 10134 Torino · 011 793 14 55 · info@skassapanza.it — footer ufficiale

## Asset Higgsfield (gpt_image_2_6_flare high 2k · magi_2 1080p audio off)

Riferimenti ufficiali importati: `Paoli-8.jpg` (burger in mano), `skassa.jpg` (burger), `panino-muro-1.png` (torre).
Immagini: k0 strati sospesi su piedistallo, k1 burger composto (non usato nel video, solo riserva), k2 cheddar sul
patty, k3/k4 torre base/cima, k5 mani, k6 strati su trasparente (8 ritagli), k7 pani nero/brioche, k8 extra
(pollo corn flakes, uovo, onion rings, guacamole, pulled pork, patty), k9 poster 4:5 (thumb).
Video: drop 6 s (k0 start), cheddar 5 s (k2), tower 6 s (k3→k4), hands 5 s (k5).
