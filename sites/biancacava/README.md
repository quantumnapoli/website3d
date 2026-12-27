# BIANCACAVA MARMI

- **Slug**: `biancacava` · **Settore**: `marble` · **Collezione**: V6, n. 21
- **Marchio di fantasia.** Due ricerche web: nessun «Biancacava» o «Bianca Cava» nel settore. Esiste però un'azienda vera dal nome simile,
  **Bianco Cave** (pietra leccese, https://www.archiexpo.com/soc/bianco-cave-55093.html): da valutare prima di un uso commerciale. Non è una verifica di marchio registrato.

## Prompt del committente (testuale)

> Il tuo sito è il n. 21: slug `biancacava`, i marmi (nome completo, scena e gesto di partenza in docs/COLLECTION-VOL6.md; nome da verificare sul web prima di partire). Nessun render finale: la coda è piena. Usa foto e riprese vere Envato (massimo 2 video e 3 foto: cava dall'alto, lastre di marmo ad alta definizione, stanza finita) e WebGL per la lastra: riflesso lucido, venature che scorrono, luce radente. Scena forte: dalla cava vera si stacca un blocco, si apre a libro in lastre e le venature a specchio riempiono lo schermo, poi diventano un tavolo, un bagno o una scala. Gesto: scegli il punto della lastra da tagliare (trascina, dito, tastiera) e vedi il pezzo finito con le tue venature. Sezioni concrete: marmi e pietre, lavorazioni (taglio, lucidatura, posa), cucine, bagni, scale, tavoli su misura, come si cura il marmo (acidi e macchie, detto con correttezza), visita al magazzino, preventivo dimostrativo. Evita il look «lusso bianco e oro»: colori decisi, moderno, grafica netta. Il committente detesta il 3D che sembra Blender. Caratteri da evitare perché già usati: Livvic, Quicksand, Rubik, Mona Sans.

Riga di `docs/COLLECTION-VOL6.md`: «Marmo · Dal fianco del monte alla lastra al lavabo · Sceglie la vena della lastra».

## Concept

La prima schermata è una lastra vera vista dall'alto. Il nome, la frase e il menu sono fori passanti: sotto si vede il blu oltremare.
A destra ci sono i pezzi appena tagliati, sollevati dal loro foro: un piano tondo, un top con lavabo, due gradini.

- **Dalla cava al pezzo** (fissata, segue lo scroll): la lastra si apre in due e mostra la cava vera; la camera si avvicina, un filo arancio
  segna il blocco, il blocco esce, diventa dieci lastre, due si aprono a libro e riempiono lo schermo. Il filo ritaglia il piano di un tavolo,
  lo scarto cade e il piano va a combaciare con quello di una **foto vera**. Un taglio obliquo apre poi il bagno (marmo verde) e la scala (gradini neri).
- **Isola**: foto vera di una cucina; il marmo del fianco e del piano cambia con la pietra scelta, con la luce della foto.
- **Gesto**: il contorno si trascina sulla lastra (mouse o dito), frecce per spostarlo, R o pulsante per ruotarlo. Il pezzo finito
  compare dentro la foto della stanza (tavolo, isola, top del bagno, gradini) con proprio quel ritaglio; le misure dei pezzi sono stimate dalle foto. Quattro pezzi, quattro pietre. La scelta passa al preventivo.
- **Cura**: limone, vino e olio cadono sulla pietra e lasciano segni diversi (opaco, colorato, scuro); si confrontano le tre finiture.
- **Tipografia**: Alata (OFL), un solo peso. Tratto costante come il percorso di una fresa, punti tondi come fori di trapano.
- **Colori**: fondo `#222fd8`, testo `#f8f9fb` (scuro `#10133a`), accento `#ff5a1f`.
- **Zero render Blender.** Di calcolato nel browser restano solo il blocco e le lastre che si aprono; tavolo, bagno, scala e cucina sono fotografie.

## File

| File | Cosa fa |
|---|---|
| `main.js` | regia, sezioni, gesto, modulo |
| `gl.js` | base WebGL2: fotogrammi che si sommano a scena ferma, risoluzione che si adatta |
| `taglio.js` | lastra dall'alto con fori, pezzi sollevati, ombre, riflesso, macchie |
| `pietra.js` | blocco e lastre che si aprono |
| `stanze.js`, `misure.js` | foto di tavolo, bagno, scala e cucina con il marmo scelto; prospettive misurate sulle foto |
| `cucina.js` | marmo dell'isola nella sezione Pietre |
| `dati.js` | pietre, pezzi, misure |
| `media/cava/`, `media/cava-p/` | 60 fotogrammi della ripresa, schermo grande e telefono |
| `media/ferma-*.webp` | immagini ferme per il movimento ridotto |

Lavorazione delle immagini: `scripts/v6-render/biancacava/`. `?fermo` nell'indirizzo mostra la versione ferma.

## Fonti

Lette solo nei risultati di ricerca, per sezioni, lessico e cura: https://www.edilizia.com/?p=35854 · https://www.edilizia.com/?p=64114 ·
https://www.cronoshare.it/servizi/marmisti · https://www.cosedicasa.com/fai-da-te/cura-pulizia/come-pulire-superfici-pietra-naturale-marmo-68316 ·
https://www.sklum.com/blog/it/come-pulire-marmo/ · https://www.altroconsumo.it/casa-energia/pulizie/consigli/come-pulire-legno-e-marmo

## Licenze Envato (progetto «BIANCACAVA MARMI», 24/12/2026)

| Tipo | Titolo e autore | Pagina | Licenza |
|---|---|---|---|
| Video | Aerial View of White Marble Quarry Landscape, philberrry | https://app.envato.com/stock-video/bbb9f600-701f-4b3e-8934-52d807433d25 | 0f5982a7-956a-48eb-ab18-65483211c865 |
| Video | Marble Cutter Cutting Through White Slab Close Up, BlackBoxGuild | https://app.envato.com/stock-video/de6f4e2b-2d48-4c20-8648-8011228cbe4e | 49bf5a43-74ed-47a3-bd1f-30b01bd68ecc |
| Foto | Elegant Grey Veined Marble Pattern, Polished Stone, CCpreset | https://app.envato.com/photos/7aab7bc4-7b3c-4e10-9e21-35654230f740 | daa6a9eb-ac57-4faf-a577-c4133dc424ae |
| Foto | Intricate Green Marble Texture with Deep Veining and Natural Patterns, Kufotos | https://app.envato.com/photos/14038d16-5482-4bdf-bf4f-21b891690efd | 2cefd183-4496-43e3-b64c-bc66dc9afc01 |
| Foto | Modern Kitchen Design with Marble Accents, FollowTheFlowStudio | https://app.envato.com/photos/51c31347-804a-4557-83c9-38709cf830df | a7007cef-d898-4f75-8f94-62f21a9d4c44 |
| Foto | Modern Dining Room with Marble Table and Chairs, Angelov1 | https://app.envato.com/photos/3f91a1cf-49d0-405b-9626-e617efe42008 | c34a94ef-353c-4d58-9cbd-efd61ca10954 |
| Foto | Modern Bathroom Interior with Double Sink and Marble, bisualphoto | https://app.envato.com/photos/aae9ab01-e056-4f55-a1c0-eb4794b34031 | d0bc1827-0590-4193-afd4-2de4d600d5b1 |
| Foto | Marble Staircase with Potted Plants in Luxury Home, pro_creator | https://app.envato.com/photos/c42c4d90-eff5-4b92-9891-cd52c8862f52 | 8d07a2b6-bf62-4ac1-bca4-5ed453fa03b8 |

**Ritocchi**: la ripresa della cava scorre al contrario (da lontano a vicino); le lastre rossa e nera sono varianti di colore delle due foto
vere; il marmo dell'isola in cucina è sostituito con la pietra scelta, e così il piano del tavolo,
il top con alzata del bagno e le pedate della scala; le foto di tavolo e scala sono corrette nel bilanciamento del bianco. Nessuna persona ritratta.

## Dati

Pietre, misure, servizi e fasi di lavoro sono esempi. Il peso usa 2.700 kg al metro cubo. Indirizzo, orari, prezzi e nomi commerciali delle
pietre vanno forniti dal cliente. Il modulo non invia nulla. `noindex`.

## Checklist

- [x] Prima schermata: nome, prodotto grande, frase concreta
- [x] Scena legata allo scroll, sempre in avanti
- [x] Gesto con mouse, dito e tastiera
- [x] 390×844, 1366×700, 1440×810, 1920×1080, movimento ridotto, nessun errore in console
- [x] `scripts/test-sites.mjs --only=biancacava` passa; immagini sotto 400 KB
- [ ] Prova su telefoni veri, su Safari e con scheda grafica vera
