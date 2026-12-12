# Con Mollica o Senza — MOLLICA / SENZA · Storyboard

Concept (docs/CONCEPTS.md, riga 04): tutto il sito è una **scelta binaria**. Due versioni dello stesso mondo —
**CON** (arancio `#ff4f19`) e **SENZA** (azzurro `#1899f0`) — divise da una linea gialla (`#fccb19`) che lo scroll
sposta. La linea è anche il coltello: nella hero taglia il panino (render Cycles da Blender, sequenza scrubbata) e lo apre in due metà, una "con mollica" e una "senza". La storia "dalla gastronomia a TikTok" diventa un
feed verticale di frame 9:16 che scorrono nello spazio 3D.

Prodotto simbolo: **Donato** — "Crudo, burrata e crema di pistacchio" (Allergeni 1-7-8), dal menù della home.
Foto ufficiale `Donato.webp` usata come `image_references` per i keyframe Higgsfield.

Font: Bebas Neue e Montserrat (entrambi del brand, su Google Fonts: nessuna sostituzione). Logo ufficiale
`Logo-con-Mollica-o-senza.avif` (520×159) → upscale Higgsfield 2k + alpha ricostruita (`media/brand/logo.webp`,
non ridisegnato). Mascotte ufficiale `Con-Mollica-o-Senza.webp` (`media/brand/mascotte.webp`).

| # | Scena (id) | Scroll | Cosa succede | Asset |
|---|---|---|---|---|
| 0 | Loader | — | Schermo diviso arancio/azzurro, logo ufficiale, la linea gialla cresce dall'alto come barra di caricamento. | logo |
| 1 | **La domanda** `#domanda` | 400vh sticky | Wow < 2 s: i due mondi entrano da lati opposti, il **logo in 3D** entra ruotando fino al riposo e la linea cade dietro di lui (flash). Il logo è modellato in Blender dal logo ufficiale, senza ridisegnarlo (`blender/logo3d.py`: area bianca vettorializzata e gonfiata come un tubo laccato, contorno nero come lastra profonda che sostituisce l'ombra disegnata; riflessi arancio CON da sinistra e azzurri SENZA da destra), render Cycles di 41 fotogrammi (rotazione da -34° a +34°) disegnati su canvas 2D: il fotogramma segue la linea gialla (scroll e trascinamento) e il puntatore, con dissolvenza tra fotogrammi vicini; su touch un respiro lento. Parola gigante MOLLICA/SENZA che cambia attraversando la linea. Uscita: la linea spazza tutto a sinistra, il logo si allontana verso l'alto → il mondo SENZA (azzurro) riempie lo schermo. Nessun panino in 3D nella hero: il rifacimento del solo pane (`blender/pane.py`) non ha raggiunto la qualità fotografica ed è rimasto fuori. | `media/logo3d/d`, `media/logo3d/m`, `media/logo3d/poster.webp` |
| 2 | **Il taglio** `#taglio` | 300vh sticky | Match-cut sullo stesso azzurro: video MAGI-2 scrubbato, il Donato si scompone in strati sospesi. Titolo DONATO char-split, ingredienti dal menù, callout con linea che disegna verso crudo / burrata / crema di pistacchio. Uscita: tendina diagonale arancio. | `taglio.mp4` (k0 → k1) |
| 3 | **Il menù** `#menu` | GSAP pin +420% | Banco a due colori: sfondo diviso arancio/azzurro con la linea al centro, la fila di panini (foto ufficiali scontornate dal fondo azzurro) scorre orizzontalmente; quello che attraversa la linea si ingrandisce, nome gigante + ingredienti + allergeni come sul sito. Tilt 3D al puntatore. Ultima card "Crea il tuo panino — Massimo 3 ingredienti". | 14 foto ufficiali `media/official/p-*`, `c-*` |
| 4 | **Culetto** `#culetto` | 260vh sticky | La linea scappa a destra: mondo arancio pieno. Video scrubbato del culetto (push-in, vapore), marquee "CULETTO" che accelera con la velocità di scroll, i quattro culetti del menù. Uscita: iride verso il nero. | `culetto.mp4` (k7) |
| 5 | **La storia** `#gastronomia` | 300vh sticky | Dolly-in nella gastronomia (video scrubbato), le frasi della storia appaiono parola per parola. Finale: lo schermo si restringe in un frame verticale 9:16 con angoli arrotondati (zoom-through inverso dentro lo "schermo del telefono"). | `gastronomia.mp4` (k6) |
| 6 | **Il feed** `#feed` | 620vh sticky | Scena Three.js: corridoio di 12 frame verticali 9:16 (foto ufficiali della storia e delle sedi, panini ufficiali su card arancio/azzurre, still Higgsfield) composti su canvas con didascalie; la camera vola nel feed, i frame ruotano verso di lei, cuori che salgono. Capitoli: Il Boom di TikTok → Una nuova avventura → Espansione e Gratitudine → contatore "oltre 4 milioni". | foto ufficiali `story-*`, `s-*`, `feed-1/2` (k10, k11) |
| 7 | **Dove ci troviamo?** `#sedi` | GSAP pin +560% | Tabellone binario: a sinistra (arancio) l'anno che scatta, a destra (azzurro) città, indirizzo e punto di riferimento; al centro, sulla linea, la foto ufficiale della sede che entra con wipe verticale. 8 sedi 2023→2026. Mobile: linea orizzontale. | 8 foto ufficiali `s-*` |
| 8 | **Finale** `#finale` | 260vh sticky + CTA | Video scrubbato (orbita con briciole sospese), logo ufficiale, "Il panino che lascia il segno". Scelta finale CON / SENZA: due metà schermo, l'hover sposta la linea; entrambe portano al menù ufficiale. CTA al sito ufficiale + concept-note. | `finale.mp4` (k8), mascotte |

## Testi del brand (fonte: conmollicaosenzashop.it, letti il 28/11/2026)

- "Con Mollica o Senza - Il panino che lascia il segno" — `<title>` home
- "Con Mollica o Senza? Dove la semplicità incontra il sorriso" — home, H1
- "Con Mollica o Senza offre un’ampia scelta di panini unici che combinano semplicità e gusto." — home
- "Scopri il nostro menù" — home (bottone)
- Panini, ingredienti e allergeni (Donato, Steven, Mamma, Maradona, Pino Daniele, Puork, Barese, Napoli, Capri,
  Rossella, Nicolas, Padovano, Culetto e ammor / della felicità / della tradizione / che gode, "Crea il tuo panino —
  Massimo 3 ingredienti") — home e /menu/
- "Il Mio Viaggio: Da Gastronomia a TikTok e Oltre" + "Mi chiamo Donato, e questa è la mia storia. Da una semplice
  gastronomia al successo su TikTok, ho trasformato una passione in un sogno." — home
- "La Mia Storia: Da una Gastronomia a un Sogno", "L'Inizio di Tutto", "Tutto è iniziato in una piccola gastronomia
  locale, dove preparavo panini ogni giorno con passione.", "Durante le pause, ho iniziato a registrare video su
  TikTok, condividendo momenti divertenti e autentici.", "Quel piccolo gesto, nato per gioco, si è presto
  trasformato in qualcosa di molto più grande.", "Il Boom di TikTok", "I miei video hanno iniziato a circolare
  velocemente…", "Una nuova avventura", "L’incontro con Steven è stato fondamentale…", "Espansione e Gratitudine",
  "Questo viaggio, da dipendente a imprenditore, è stato possibile solo grazie al sostegno dei miei follower.",
  "Con oltre 4 milioni di persone che ci seguono" — /la-storia/
- "Dove ci troviamo?" + sedi con anno, indirizzo e riferimento (Napoli Via Pignasecca 29, Milano Piazza Armando
  Diaz 1, Roma Piazza Di Pietra 62, Milano take away Viale Brianza 15, Torino Via Urbano Rattazzi 1l, Bari Corso
  Vittorio Emanuele II n.90, Padova Via del santo 64, Palermo Via Isidoro La Lumia, 11a) — /location/ e home
- Testi evocativi senza fatti (scritti per il concept): "Una linea. Due mondi.", "Da che parte stai?", "Scorri e
  taglia", "Scegli tu".

## Asset Higgsfield

Keyframe `gpt_image_2_6_flare` (high, 2k), ref foto ufficiali (Donato, Steven, Culetto e ammor, Tagliere):
k0 Donato intero su azzurro · k1 Donato scomposto in strati · k2 sezione con mollica · k3 sezione svuotata ·
k4 profilo laterale ortografico (texture 3D) · k5 vista dall'alto (texture 3D) · k6 gastronomia · k7 culetto su
arancio · k8 Donato con briciole sospese · k9 poster 4:5 diviso (thumb) · k10/k11 frame verticali per il feed.

Video `magi_2` (1080p, audio off): taglio 6 s (k0→k1) · gastronomia 6 s (k6) · culetto 5 s (k7) · finale 6 s (k8).
Upscale logo: `bytedance_image_upscale` 2k.

## Fase 2 (28/11/2026): realismo, fluidità, CTA

- Hero (fase 2, poi sostituita): il panino Three.js era diventato un render Cycles di 72 fotogrammi; giudicato "dozzinale" dal committente, è stato tolto insieme ai suoi file.
- Hero (fase 3, 12/2026): solo il logo in 3D. Render riproducibile con `python blender/logo3d.py --out <dir>` (bpy 5.3, Cycles CPU, 41 fotogrammi 1400×600, 96 campioni) e `REST=17 python3 blender/encode_logo.py <dir> media/logo3d`; le misure stampate vanno in `LOGO3D` dentro `main.js`.
- Fluidità: maschere dei due mondi e linea via transform (niente clip-path/left per frame), niente backdrop-filter,
  niente mix-blend sul flash a tutto schermo, grana statica, stage WebGL acceso solo nel feed, video lontani a
  preload metadata fino all'avvicinamento.
- CTA: "Trova la sede" sempre in nav (→ /location/), banda gialla dopo il menù ("Scopri il nostro menù" + sedi),
  finale con CTA grande, 8 indirizzi, Instagram e TikTok indicati dal sito ufficiale.
