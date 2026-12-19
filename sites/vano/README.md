# VANO — Un corridoio, otto opere

Sito 1 della **Flat Depth Collection Vol. 03** (`docs/COLLECTION-VOL3.md`). Valgono le deroghe della collezione:
nessun video, brand di fantasia, immagini generate dove servono.

## Prompt del progetto

Dal committente, sul riferimento del corridoio wireframe (19/12/2026):

> Sì, sono diversi effetti, in realtà. Dovrebbero essere due o tre siti diversi. Sicuramente fai l'effetto del corridoio nel nuovo sito. Te ne giro altri.

E, per tutta la collezione:

> Per ognuno di questi devi ripropormi un'alternativa con lo stesso stile, ma con effetti che simulino il 3D. Se serve, crea delle immagini che poi puoi girare. Non so se generare video, ma non credo.
>
> Deve essere tutto molto flat, con effetti che sembrano uscire dallo schermo. Questi sono i riferimenti. Creami una decina di nuovi siti.

## Dati del progetto

- **Brand**: VANO (di fantasia)
- **Settore** (`sector` in `sites.json`): `art`
- **Sito ufficiale**: nessuno
- **Riferimento**: pin "Immersive 3D Corridor Portfolio Website" (corridoio a griglia con i progetti appesi come in una mostra).
  Ripresi: corridoio a fil di ferro, opere su pareti, soffitto e pavimento, titolo dell'opera in basso a sinistra, tacche a destra,
  scheda accanto all'opera, sala chiara e sala scura. Nuovi: nome, testi, opere, lettere all'ingresso, parete di fondo, uscita.
- **Informazioni verificate**: nessuna, tutto è dichiaratamente di fantasia (vedi `concept-note`).

## Concept

- **Idea portante**: non si sfoglia, si cammina. Lo scroll è il passo lungo un corridoio disegnato con poche linee.
- **Protagonista**: le otto opere, piani piatti appesi alle quattro facce del corridoio.
- **Cosa esce dallo schermo**: l'opera toccata si stacca dal muro, si piega come un foglio in volo e viene in primo piano
  accanto alla sua scheda. Al passaggio del cursore si solleva dalla parete.
- **Piani di profondità**: lettere V-A-N-O all'ingresso a quattro profondità (la camera le attraversa), griglia che sfuma in
  lontananza, opere, testi fissi in HTML.
- **Camera**: avanza con lo scroll lungo un corridoio che serpeggia appena; vicino a un'opera si gira verso di lei e si scosta
  verso la parete opposta; segue il puntatore, e su touch ondeggia da sola.
- **Luce**: sala scura per le prime quattro opere, sala chiara dalla quinta; il pulsante in alto inverte.
- **Palette e font**: nero `#0a0a0b`, avorio `#f2efe8`, un solo segnale `#ff4a1c`. Bricolage Grotesque 800 e DM Mono.
- **Call to action**: nessuna esterna. "Rifai il percorso" riporta all'ingresso.
- **WebGL**: sì (Three.js). È l'unico modo sensato di fare un corridoio in prospettiva che si percorre; i materiali sono piatti,
  senza luci né tone mapping.

## Storyboard

| # | Scena (`id`) | Scroll | Cosa succede | Tipografia |
|---|---|---|---|---|
| 1 | `ingresso` | 0-100vh | Apertura tracciata dal contatore, lettere che si accendono, scatto della camera; poi la camera le attraversa | Titolo in basso a sinistra, reveal per riga |
| 2 | `corridoio` | 900vh | Vuoto sotto i piedi, mezzo giro di avvitamento. Otto opere: destra, sinistra, soffitto, sinistra, destra, pavimento, destra, sinistra. A metà la sala diventa chiara | Titolo dell'opera che cambia, conteggio, tacche a destra |
| 3 | scheda | al tocco | L'opera vola in primo piano piegandosi; il resto si attenua; scheda con tecnica, formato, posizione | Titolo grande, righe di specifiche |
| 4 | `indice` | 260vh | Parete di fondo con le otto opere in miniatura, toccabili; poi la parete si frantuma e la camera passa oltre | "Tutte insieme, per una volta." |
| 5 | `uscita` | 100vh | Un foglio di colore pieno copre il corridoio | Titolo a parole, elenco delle opere |

Indice a tutto schermo dal pulsante in alto: porta alla campata dell'opera scelta.

## Immagini generate

Higgsfield `gpt_image_2_6_flare`, `quality: high`, `resolution: 1k`. Otto immagini, circa 18 crediti. Nessuna contiene testo.

| file | formato | soggetto (sintesi del prompt) |
|---|---|---|
| `media/marea.webp` | 4:5 | marina astratta a fasce di colore, disco di sole |
| `media/alveare.webp` | 1:1 | celle esagonali estruse, luce ambra |
| `media/semina.webp` | 16:9 | punti bianchi su verde che si raccolgono in un vortice |
| `media/controluce.webp` | 4:5 | lunga esposizione di un passo di danza, volto non riconoscibile, fondo rosso |
| `media/erbario.webp` | 4:5 | tre fiori sintetici blu e viola su nero |
| `media/moire.webp` | 1:1 | scacchiera deformata a vortice, bianco e nero |
| `media/corrente.webp` | 16:9 | linee verdi parallele ondulate su nero |
| `media/neon.webp` | 4:5 | tubi luminosi in una stanza di cemento |

Peso totale di `media/`: meno di 1 MB.

## Checklist (adattata alle deroghe Vol. 03)

- [x] Meccanica pseudo-3D legata allo scroll (camera lungo il corridoio, scrub) e al puntatore
- [x] Elemento che esce dallo schermo (opera che si stacca e viene in primo piano)
- [x] Almeno tre piani di profondità
- [x] Transizione non banale (cambio di luce a metà, foglio di colore pieno all'uscita)
- [x] Reveal tipografici
- [x] Microinterazioni: etichetta "Apri" che segue il cursore, sollevamento al passaggio, pulsanti
- [x] Variante touch: tocco per aprire, pulsante "Apri l'opera", ondeggiamento autonomo
- [x] Fallback senza WebGL (griglia di opere con testi) e `prefers-reduced-motion`
- [x] Zero errori in console, zero 404 (`scripts/test-sites.mjs --only=vano`: PASS)
- [x] Screenshot desktop e mobile guardati (ingresso, cinque opere, apertura, indice, cambio luce, parete di fondo)
- [ ] Video: non previsto (deroga)

## Passata wow (19/12/2026)

Il committente ha giudicato la prima versione "carina ma statica". UI, palette, font e testi sono rimasti; è cambiato ciò che succede.

- **Apertura** (loader e ingresso sono la stessa scena WebGL, senza tagli): schermo nero, un contatore vero (font + otto immagini,
  durata minima 1,6 s, massimo 6 s) traccia il corridoio dal punto di fuga verso chi guarda; al 100 le lettere V-A-N-O si
  accendono una alla volta in fondo, la camera arretra, poi scatta dentro il corridoio (campo che si allarga, scie), supera di
  poco il punto d'arrivo e si assesta. Il contatore esce verso l'alto e al suo posto sale il titolo. Si salta con clic, tasto o
  rotella (la sequenza corre a 4×). Con `prefers-reduced-motion`: circa mezzo secondo, niente scatto.
- **Corridoio con eventi**: curve più decise; tra la seconda e la quarta opera il pavimento sparisce (resta una passerella sopra
  un pozzo, linee in colore di segnale); tra la quarta e la sesta il corridoio si avvita di mezzo giro e la camera con lui;
  la velocità di scroll allarga il campo visivo, stira scie lungo le pareti, piega le opere e inclina il titolo.
- **Opere**: sono scatole, tre a spessore (Alveare, Erbario, Vetro acceso) con fianchi e retro pieni. Al passaggio si staccano
  dal muro, si girano verso chi passa e lasciano sul muro un'ombra piena in colore di segnale. All'apertura l'opera vola al
  centro piegandosi, la camera le fa un giro completo attorno, poi l'opera si accosta alla scheda.
- **Finale**: i 40 pannelli della parete di fondo si riempiono, si staccano insieme alle otto miniature e la camera li attraversa;
  lo spazio oltre la parete è del colore dell'uscita, che così arriva senza stacco.
- **Puntatore**: sguardo con più escursione, trascinamento per girare la testa (su touch trascinamento orizzontale), etichetta
  del cursore con stati ("Apri", "Gira"), pulsanti magnetici, anello di conferma al clic, titolo dell'opera che entra per lettera.
- **3D**: nessun modello generato né nuovo file: non c'è un prodotto, l'oggetto è lo spazio. Tutto procedurale in `main.js`
  (linee con shader proprio per tracciamento, nebbia e scie; scatole con shader di piega). Nessun postprocessing.
- **Crediti Higgsfield spesi in questa passata**: 0. Nessuna immagine nuova.
- **Struttura**: `corridoio` 900vh, `indice` 260vh (arrivo alla parete, sosta, frantumazione). `window.__vano` conservato
  (in più: `panels`, `intro`, `head`, `goTo`, `scrollForZ`).

## Stato e note

- Stato: completo in locale, non pubblicato.
- Limiti: gli screenshot sono fatti con GPU software, la fluidità su hardware reale non è stata misurata. Su telefono in verticale
  le miniature della parete di fondo sono piccole (restano toccabili e si aprono grandi). Le linee sono a 1 px: su schermi molto
  densi risultano sottili.
- Limiti della passata wow: nel tratto avvitato la camera ruota con il corridoio, a scroll molto veloce può dare fastidio (con
  reduced motion lo scroll non ha inerzia ma la rotazione resta). Chiudendo una scheda a metà giro la camera torna di colpo al suo posto.
  Senza WebGL la griglia di ripiego compare dopo il foglio d'uscita (comportamento precedente, non toccato).
- Autovalutazione: impatto visivo 9, originalità 7 (la struttura segue da vicino il riferimento, come richiesto), animazioni 9,
  qualità media 8, fluidità scroll non misurata su hardware reale, mobile 8, storytelling 8, complessivo 8,5.
