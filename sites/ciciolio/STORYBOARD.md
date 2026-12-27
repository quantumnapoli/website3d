# Ciciolìo — CALDO DI FORNO · Storyboard

Concept (docs/CONCEPTS.md, riga 03): il racconto del pane. Lo scroll è il tempo di una giornata di
lievitati: **farina → impasto → forno → cinque pani → panino → chiosco**. Un "termometro" verticale a
sinistra si scalda con lo scroll (dal crema della farina all'arancio del forno) e la nav indica la fase.

Tratto verificato da cui parte tutto (home ciciolio.it): "L'hamburger di carne magra e ben cotta, con
pane home made e ben caldo quando avvolge il cibo" + "I lievitati sono fatti da noi giornalmente".
Prodotto simbolo: **Smetto Quando Voglio** (primo panino del menu), foto ufficiale usata come
`image_references` per i keyframe del panino; foto ufficiale **Bedda Matrix** come riferimento del pane.

Font: **Kalam 700** (Google Fonts, al posto di *Tasty* di Hubert Jocham, commerciale: stesso pennarello
corsivo inclinato dei titoli del sito) · **Dosis** (font del brand, Google Fonts) per testi ed etichette
maiuscole spaziate come "CHIOSCO E CUCINA". Colori: dai CSS globali Elementor del sito
(`#1A1919` primary, `#8D7559` secondary, `#D3BC8D` accent, `#E4E4E3`, `#D1C9BD`) e dal logo (verde
`#002913`, crema `#ECDDC2`). L'arancio `#E8822E` è solo *luce del forno* (shader/glow), non un colore brand.
Logo ufficiale: `media/brand/logo-dark.png` (versione chiara per fondi scuri), `logo-light.png` (marrone
per fondi chiari), mascotte `mascot.png` (dal favicon ufficiale).

| # | Fase (nav) | Scroll range | Cosa succede | Asset |
|---|---|---|---|---|
| 01 | **Farina** — Reveal | `#farina`, 320vh sticky | (Intro rifatta a dicembre 2026, vedi README.) Il video nasce in una finestra in basso che si accende col caricamento reale, poi si apre a tutto schermo e va in riproduzione; sul soffio di farina del video esplode la farina WebGL (shader points, spinta dal puntatore); poi logo ufficiale, h1 "Hai già provato Ciciolìo?", nav e CTA ai margini; il video rallenta e si ferma sul soffio. Scroll: video scrubbato da dove si è fermata l'intro (dolly-in sulla farina nel fascio di luce), il logo sale e si sfoca, parole cinetiche FARINA / ACQUA / TEMPO (evocative), le particelle iniziano a vorticare verso il centro. | `hero.mp4` (MAGI-2 da k0), particelle 3D |
| 02 | **Impasto** — Product | `#impasto`, 460vh sticky | La farina si **condensa** in una palla d'impasto 3D (particelle → sfera, poi mesh con texture impasto, vertex displacement che "respira" e lievita: base schiacciata, cupola che cresce). Zoom-through dentro l'impasto: la superficie riempie lo schermo e si apre sul video reale della lievitazione (time-lapse scrubbato). Kinetic type: "I lievitati sono fatti da noi giornalmente." + anello SVG del tempo di lievitazione. | geometria procedurale + `tex/dough.jpg`, `rise.mp4` (MAGI-2 k1→k2) |
| 03 | **Forno** — Experience | `#forno`, 380vh sticky | Transizione a **bocca di forno**: una maschera ad arco (clip-path inset con raggi superiori) sale dal basso e si apre sul video della cottura scrubbato (l'impasto crudo diventa un panino dorato). Braci 3D che salgono, il termometro laterale vira all'arancio, glow che pulsa. Testo: "pane home made e ben caldo quando avvolge il cibo". | `bake.mp4` (MAGI-2 k3→k4), braci 3D |
| 04 | **Cinque pani** — Ingredients | `#pani`, 720vh sticky | Il panino esce dal forno e diventa 3D (crosta con texture generata, timbro "Ciciolìo" impresso come sui panini veri delle foto ufficiali, vapore). Lo scroll lo trasforma nei 5 lievitati del menu: pane artigianale → pane ai 5 cereali (semi istanziati sulla crosta) → focaccia artigianale (si allarga e schiaccia, fossette) → focaccia ai 5 cereali → focaccia al carbone vegetale (crosta nera). Per ogni pane: i panini del menu che lo usano (dalle schede prodotto). Indice cliccabile. Uscita: il panino si **taglia** e il cappello si solleva. | geometria procedurale, `tex/crust.jpg`, InstancedMesh semi |
| 05 | **Panino** — Product | `#panino`, 380vh sticky | Raccordo sul taglio: video scrubbato in cui il cappello scende e "avvolge" il panino Smetto Quando Voglio (ingredienti ufficiali come callout). "Per i nostri burger di carne usiamo carne fresca di razza Romagnola." | `close.mp4` (MAGI-2 k5→k6) |
| 06 | **Menu** — Brand | `#menu`, pin orizzontale GSAP | Cambio colore pieno: il crema `#ECDDC2` sale con bordo a "crosta" (SVG ondulato). Galleria orizzontale pinnata dei 16 panini con le **foto ufficiali**, nomi e ingredienti dalle schede, tilt al puntatore, numero e tipo di pane. Testo del burger vegetariano. | 16 foto ufficiali |
| 07 | **Chiosco** — Brand | `#chiosco` | Foto ufficiali di Marzio al chiosco e dei tavolini (parallax, cornici). Citazioni dal Chi siamo. Marquee "Chiosco e cucina · Bologna" che accelera con la velocità dello scroll; mascotte che saluta (hover). | `official/marzio.jpg`, `official/chiosco.jpg` |
| 08 | **Ti aspetto** — Finale | `#finale`, 300vh sticky | Sul crema "Ci trovi in Via Giuseppe Massarenti, 13/2 a Bologna." Poi la seconda bocca di forno: l'arco si apre sul panino davanti al forno (orbit scrubbato, braci 3D), logo ufficiale, "Ti aspetto. Per panini stupefacenti e per condividere sogni.", indirizzo, CTA "Vieni a trovarmi" → sito ufficiale. Footer concept-note. | `finale.mp4` (MAGI-2 k10) |

## Testi del brand (fonte, citati fedelmente)

- "Hai già provato Ciciolìo?" — home (h1)
- "Chiosco e cucina" — logo ufficiale
- "L'hamburger di carne magra e ben cotta, con pane home made e ben caldo quando avvolge il cibo, per regalarti un gusto eccezionale e un giusto rapporto qualità/prezzo." — home
- "Ma soprattutto ti conquisterà l'accoglienza coinvolgente ed emozionante di Marzio." — home
- "Per i nostri burger di carne usiamo carne fresca di razza Romagnola." · "I lievitati sono fatti da noi giornalmente." · "Il burger vegetariano è fatto con ceci, feta, uovo, cumino, prezzemolo e spezie." — home, "I nostri panini"
- Nomi e ingredienti dei 16 panini — schede `/panino/<nome>/`
- "Hamburger spettacolari, cottura perfetta, consegne puntuali." · "Ho cominciato questa attività da una crisi… le cose più belle accadono così." · "“Seguo il mio sogno”." · "I panini che piacciono tanto nascono dall'aver inseguito e realizzato un sogno migliore." · "Ma è come le vendite, è un gioco di squadra." · "Le giuste persone intorno sono la chiave." · "Ti aspetto" · "Per panini stupefacenti e per condividere sogni." · "Vedrai, ti coinvolgerò coi racconti delle mie peripezie e di come creo gli hamburger." · "Vieni a trovarmi" — /chi-siamo/
- "Ci trovi in Via Giuseppe Massarenti, 13/2 a Bologna." / "Via Giuseppe Massarenti, 13/2 40138 Bologna" — home, footer
- Social: solo Facebook `facebook.com/Ciciolio/` (i link Instagram/TikTok del sito puntano a un altro brand: non usati).

## Asset Higgsfield

Keyframe `gpt_image_2_6_flare` (high, 2k; ref: foto ufficiali Smetto Quando Voglio / Bedda Matrix):
k0 farina nel fascio di luce · k1 palla d'impasto · k2 impasto lievitato · k3 panino crudo in forno ·
k4 panino cotto in forno · k5 panino aperto (cappello sospeso) · k6 panino chiuso · k7 poster 4:5 (thumb) ·
k10 panino davanti alla bocca del forno · texture impasto e crosta (1:1, per la scena 3D).

Video `magi_2` (1080p, audio off): hero 8s (k0) · rise 6s (k1→k2) · bake 6s (k3→k4) · close 6s (k5→k6) ·
finale 6s (k10).
