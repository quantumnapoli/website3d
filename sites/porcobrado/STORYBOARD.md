# Porcobrado — FUMO · Storyboard

Concept (docs/CONCEPTS.md, riga 05): **FUMO**. Lo scroll attraversa una nuvola di fumo dalla campagna di Cortona
alla brace: tre atti (affumicatura, marinatura, cottura BBQ) separati da "sipari di fumo" che si addensano e si
diradano, un contatore di ore che arriva a "100+" e, alla fine, la camera che esce dal fumo sul panino.

Ordine degli atti: il sito ufficiale descrive il processo come **affumicatura → marinatura → cottura BBQ**
(home, "Tante ore di lavoro per raggiungere la perfezione"); la meta description li elenca come "Marinatura,
Affumicatura e Cottura BBQ". La regia segue l'ordine reale del processo.

Prodotto simbolo: il **panino Porcobrado** (pane di grano antico Verna + carne di maiale affumicata, marinata e
cotta 18 ore al barbecue). Riferimenti Higgsfield: foto ufficiali `Pronto.jpg`, `porcobradobox-2panini.jpg`,
`PB_schema_per_ingredienti.webp`, `porcobrado-gallery-aboutus-007.jpg`, `allevamento_….jpg`, `DSC00109.jpg`.

Font: **Londrina Solid** (Google Fonts, al posto di BolonatHand, commerciale: lettering a mano, maiuscolo, pieno) ·
**Roboto Condensed** (font ufficiale del brand, su Google Fonts). Colori audit: rosso `#d6001c`, rosso scuro
`#5a000c`, nero `#0f0f0f`/`#1d1d1b`, crema `#f4f0e6`/`#fffcf0`, terra `#594838`/`#413529`, salvia `#74956c`/`#526a4d`.
Logo ufficiale: `media/brand/logo-white.webp` (bianco trasparente, 1435×888) e `logo-black.webp`.

## Architettura WebGL

Un solo canvas fisso sopra la pagina in `mix-blend-mode: screen` (il nero è neutro, fumo e braci "illuminano").
- **Fumo**: quad a tutto schermo agganciato alla camera, shader fbm con domain warping a due strati in parallasse,
  flusso verso l'alto, densità/tinta/calore guidati dallo scroll; il puntatore "spazza" il fumo (buco morbido) e lo fa
  vorticare. È lo strumento narrativo: si addensa fino al bianco tra un atto e l'altro e si dirada a ogni atto.
- **Braci**: `Points` con shader additivo, salgono con turbolenza; crescono nell'atto III e nel finale.
- **Panino**: tre strati fotografici (top, carne, base) ritagliati dal keyframe "esploso" Higgsfield
  (background removal Higgsfield per top/carne, maschera PIL per la base), su piani curvi in profondità; esplode,
  ruota, si ricompone. Fili di fumo tra gli strati.

## Scene

| # | Scena (id) | Scroll | Cosa succede | Asset |
|---|---|---|---|---|
| 01 | **Nebbia** `#nebbia` — Reveal | 320vh sticky | Wow < 2 s: il fumo WebGL è già denso e vortica, il logo ufficiale emerge sfocato→nitido dal fumo; il cursore apre squarci nella nebbia. Scroll: il logo sale e rimpicciolisce, il fumo si dirada mentre il video scrubbato attraversa la nebbia di Cortona fino ai maiali al pascolo. Righe cinetiche "liberi di…" entrano alternate da destra/sinistra. | `hero.mp4` (MAGI-2, k0) |
| 02 | **Idea** `#idea` — Brand | 420vh sticky, crema | Sipario di fumo bianco → fondo crema. "Quindi che cos'è il Porcobrado?" e le risposte del manifesto girano come una slot (rullo verticale), dentro un arco toscano le foto ufficiali cambiano per ogni frase. Chiude con "Il Porcobrado è il sapore della Toscana racchiuso in un panino." | foto ufficiali `allevamento`, `colline`, `maiali`, `cortona` |
| 03 | **Cento ore** `#ore` — intro atti | 160vh | Il fumo nero sale dal basso (wipe con bordo turbolento SVG) e copre il crema. Titolo "Tante ore di lavoro per raggiungere la perfezione", parte il contatore ORE nella nav. | — |
| 04 | **Atto I · Affumicatura** `#affumicatura` | 320vh sticky | Video scrubbato (crane tra le griglie nel fumo). Numerale I gigante in outline, citazione su melo e ciliegio, legni come cartellini. Uscita: il fumo si addensa fino al bianco (sipario). | `fumo.mp4` (MAGI-2, k1), foto ufficiale `affumicatore` |
| 05 | **Atto II · Marinatura** `#marinatura` | 320vh sticky | Il fumo si dirada sul video della marinatura. Le spezie ufficiali della "carne cotta BBQ" girano su un anello 3D CSS (kinetic type). | `marinatura.mp4` (MAGI-2, k2) |
| 06 | **Atto III · Brace** `#brace` | 360vh sticky | Flood rosso dal basso con bordo frastagliato, poi il video della brace; braci WebGL al massimo. Citazione sulla legna di quercia di Cortona evidenziata parola per parola, "18 ore", "100% naturale e genuina". | `brace.mp4` (MAGI-2, k3) |
| 07 | **Fuori dal fumo** `#uscita` | 340vh sticky | La camera attraversa il fumo e trova il panino (video start/end frame). Il contatore arriva a "100+". "Non è un panino, è il Porcobrado." Poi il titolo **esplode** (lettere e brandelli della fascia rossa verso la camera), resta il panino da solo con un push-in e il video si spegne nel nero (dettagli in `README.md`). | `uscita.mp4` (MAGI-2, k4→k5) |
| 08 | **Il panino** `#panino` — Ingredients | 460vh sticky, nero (sale sopra l'ultimo schermo di 07) | Scena Three.js: il panino emerge dal nero, intero e pulito (respiro, push-in), poi esplode in tre strati senza testo davanti; la camera orbita e scende; solo dopo titolo e callout per pane (grano Verna, lievito madre), carne (fettine, pezzetti, sfilaccetti), salse; ricomposizione finale. | `media/tex/*.webp` da k6, `esploso.webp` (fallback) |
| 09 | **Premi** `#premi` — Brand | flusso, crema/carta | I badge ufficiali degli European Street Food Awards "timbrano" la pagina (scale+rotate scrub), testo ufficiale sui titoli 2017 e 2022, "Più di 3000 recensioni", citazione stampa. | `premio-*.webp` ufficiali, `pronto.webp` |
| 10 | **On the road** `#strada` — Experience | pin orizzontale | Galleria orizzontale pinnata di foto ufficiali del truck e dello store, card con tilt al puntatore; testi "Il meglio deve ancora venire", store Milano. | `truck-*.webp`, `insegna`, `cortona` |
| 11 | **A casa tua** `#casa` — Finale | 200vh sticky | Il fumo sale per l'ultima volta, braci, logo ufficiale, "Il panino premiato migliore d'Europa arriva a casa tua", CTA al sito ufficiale, social ufficiali. Footer concept-note. | `thumb` (k7) come poster di sfondo |

Transizioni (nessun fade semplice): sipario di fumo WebGL fino al bianco (01→02, 04→05), wipe con bordo
turbolento SVG (02→03 nero che sale, 05→06 rosso che sale), iris/zoom-through sul video (06→07), cambio colore
pieno nero→crema (08→09), pin orizzontale (10).

## Testi del brand (fonte)

- "Il panino premiato migliore d'Europa arriva a casa tua" — home (heading "IL PANINO PREMIATO MIGLIORE D'EUROPA ARRIVA A CASA TUA")
- "Suini allevati allo stato brado, a Cortona" · "Pane da grano antico Verna" · "100 ore di lavorazione" · "Più di 3000 recensioni" — home (barra vantaggi)
- "Cinta Senese allevata a km 0" — meta description home
- "Alleviamo i nostri maiali di altissima qualità all'aperto, liberi di respirare aria pura, liberi di dormire sotto le stelle, liberi di correre, liberi di rotolarsi nel fango e grufolare tutto il giorno." — home, "La carne? Merito di maiali liberi e unici"
- "Quindi che cos'è il Porcobrado? È un'idea. È libertà. È spensieratezza. Il Porcobrado è un viaggio in motocicletta. È un bagno a mezzanotte. È una camminata su un prato a piedi nudi. È il vento. È il sole. È la pioggia." — /pages/chi-siamo
- "Il Porcobrado è il sapore della Toscana racchiuso in un panino." · "È l'irriverenza delle salse: una piccante e una alla cipolla rossa." · "NON E UN PANINO E IL PORCOBRADO" — /pages/chi-siamo
- "Tante ore di lavoro per raggiungere la perfezione" · "Il procedimento che porta al prodotto finito dura più di 100 ore, partendo da una leggera e profumata affumicatura con legno di melo e ciliegio per poi riposare alcuni giorni nella marinatura con la nostra ricetta di spezie. La cottura finale avviene esclusivamente con legna di quercia di Cortona nello speciale Barbecue da noi appositamente realizzato, che permette di cuocere la carne a bassa temperatura bagnandola con il proprio grasso fondente. Il tutto avviene senza l'uso di alcun prodotto chimico, come conservanti o additivi. Ne consegue che la nostra carne è 100% naturale e genuina." — home
- Spezie "Carne cotta BBQ: carne di maiale, sale, paprika dolce, aglio, senape, origano, pepe, semi di finocchio" — immagine ufficiale `PB_schema_per_ingredienti.webp` (home)
- "Farcito di fettine, pezzetti e sfilaccetti di carne di maiale pregiata allevato all'aperto, prima leggermente affumicata con legno di melo e ciliegio, poi marinata e infine cotta 18 ore al barbecue. Il pane è realizzato con grano antico Verna macinato a pietra." · "Nel 2017 e nel 2022, il panino Porcobrado è stato dichiarato il miglior panino in Europa agli European Street Food Award." — /pages/panino-co
- "Il nostro pane viene ottenuto con la farina di grano Verna (antico grano tenero aretino …, macinato rigorosamente a pietra) e una miscela di farine 100% toscane, impastate con lievito madre." — home
- "Il panino di Porcobrado in neanche cinque anni ha conquistato Milano e poi tutta l'Europa" — /pages/dicono-di-noi (LaCucinaItaliana.it, 17/12/2020)
- "Il meglio deve ancora venire: foodtruck" · "Siamo partiti 6 anni fa con un furgoncino sgangherato. Quel furgoncino è diventato un foodtruck, un punto di riferimento e una tappa obbligatoria in tutti gli Street Food Festival." · "Da Cortona a casa tua!" — /pages/il-truck
- "Il nostro foodtruck ha girato mezza Europa, il nostro store fisico si trova a Milano…" — home
- "PORCOBRADO STORE MILANO — Via Jacopo dal Verme, 17, 20159 Milano MI" — home, /pages/gli-stores
- Badge premi (immagini ufficiali): European Street Food Awards 2017 "Winner – Best Sandwich", 2022 "Winner – Best Sandwich", Italy 2021, Italy 2022.
- Social: facebook.com/porcobradofoodtruck, instagram.com/porcobrado_official, tiktok.com/@porcobrado_official — footer home.

## Asset Higgsfield

Keyframe `gpt_image_2_6_flare` (high, 2k): k0 colline nella nebbia con maiali di Cinta Senese (ref allevamento +
DSC00109) · k1 affumicatore (ref aboutus-007) · k2 marinatura con spezie · k3 brace di quercia · k4 muro di fumo ·
k5 panino eroe (ref Pronto + 2panini + schema) · k6 panino esploso 3:4 (→ texture 3D) · k7 poster 4:5 (thumb) ·
k8 pane di grano antico. Background removal Higgsfield su k6.

Video `magi_2` (1080p, audio off): hero 8 s (k0) · fumo 6 s (k1) · marinatura 5 s (k2) · brace 6 s (k3) ·
uscita 6 s (k4 → k5, start/end). `preview.mp4` = primi 6 s di uscita.
