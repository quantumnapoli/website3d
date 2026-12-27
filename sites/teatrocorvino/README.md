# TEATRO CORVINO, teatro

Marchio di fantasia. Rifatto da zero nella collezione Vol. 09 (`docs/COLLECTION-VOL9.md`, scheda 20).

## Prompt del committente (testuale, 27/12/2026)

> controlla gli ultimi 20 siti su netlify, cerca di capire se a parte assoumanoidi e humaniide, tutti gli altri se li puoi migliorare drasticamente, sono dei siti basic che mi metto vergogna di fare vedere... dai per favore rifall8 meglio tutto e 20

## Concept

La pagina è una serata a teatro, dal sipario chiuso all'uscita. Il palco sta fermo e sotto lo scroll cambia quello che c'è sopra, con i mezzi del teatro: teli che volano in soffitta, una botola, quinte su ruote, un fondale che cade. Mai una dissolvenza.
**Il gesto**: il sipario si tira con la mano, il telo segue il mouse o il dito. Poi si spengono le luci e un seguipersona cerca gli spettacoli dove punti.

| Sezione | Cosa succede |
|---|---|
| Cima | nome dipinto sul velluto, che si piega con la stoffa. Il sipario si tira, oppure si apre con lo scroll o dal pulsante. Se nessuno lo tocca, ogni tanto si scosta da solo |
| Cerca con la luce | sul palco c'è tutta la compagnia, le luci di sala calano in due tempi, il cerchio di luce segue mouse o dito e dice che spettacolo hai trovato |
| Cinque spettacoli | Piove in salotto, Il bosco a testa in giù, Qualcuno si è alzato, Mare di compensato, Cento fili. Un cambio lasciato a metà lo finiscono i macchinisti |
| Intervallo, foyer | il sipario si chiude, la gente è al bar, le luci del foyer calano due volte |
| Cartellone | ogni titolo riempie la riga cambiando larghezza alle lettere; aprendolo prende il colore del suo spettacolo |
| Poltrone | passi sulla pianta e la vista vola da platea a palco a loggione; anche con le frecce |
| Quinte | tre fondali uno dietro l'altro che si alzano: graticcia, camerino, sartoria |
| Abbonamento | una sedia vuota. Se non la prendi, dopo poco ci si posa il corvo |
| Biglietti | il modulo è una frase; sopra, il sipario si chiude e si riapre sullo spettacolo scelto |
| Uscita | il sipario si richiude, «Buonanotte» è dipinto dove prima c'era il nome |

## Dove scheda e materiale non andavano d'accordo

- **Sipario**: la scheda lo voleva come video comandato dal trascinamento. Nel video i teli non coincidono con la mano e dietro c'è solo il palco vuoto. Dai fotogrammi ho ricavato il profilo dei due teli e la loro maschera (`media/telo/`), così il bordo sta sotto le dita e dietro può esserci qualsiasi scena.
- **Cambi di scena**: le cinque foto allineate, da sole, permettono solo una sfumatura. Ho ritagliato i pezzi (alberi, onde, balena, stanza, tavolo, danzatrice…) e a fine cambio il palco torna esattamente alla foto.
- **Scena d'apertura**: la compagnia tutta insieme sul palco non esisteva. È un montaggio delle stesse foto (`media/compagnia.webp`).
- **`kvp`** è un palco vuoto in un'altra inquadratura e non si allinea: sul telefono la camera si avvicina al palco vero e poi arretra.
- **Corvo**: la scheda lo metteva in scena durante gli spettacoli. Il video è girato davanti al sipario con una sedia, quindi è diventato l'abbonamento.
- **Spettacoli**: cinque, uno per scenografia. I sette titoli del sito precedente sono scesi a quelli che si vedono davvero.

## Come è fatto

- Motore: `shared/engine/film/`. Niente Three.js. Tre canvas in tutto: palco e poltrone in WebGL2, corvo in 2D.
- `palco.js`: uno shader che compone sala, teli, pezzi di scena, pioggia e luci, più la regia dei cambi. `pezzi.js` è generato: coordinate degli atlanti e profilo dei teli.
- `posto.js`: pianta dei posti e volo fra le tre viste. `main.js`: gesti, scroll, cartellone, modulo.
- Media: Muse Image 2.0 e Muse Video 2.0, elenco e job in `media/MEDIA.md`. Crediti 20,75; nessuna generazione in più per questa versione.
- Caratteri: **Anybody** (SIL OFL, `fonts/OFL-anybody.txt`), scelto perché ha la larghezza variabile che serve al cartellone, e **Funnel Display** (SIL OFL, `fonts/OFL.txt`) per i testi, già nel sito.
- Il palco si disegna solo quando qualcosa cambia e si spegne quando è coperto. Le sezioni che gli salgono sopra hanno il fondo al 99,6%: con un fondo pieno Chromium lascia un rettangolo nero.
- Prima che arrivi il WebGL si vedono già nome, frase, pulsante e la foto del sipario. Senza WebGL o senza JavaScript la pagina è ferma e completa. Con movimento ridotto i cambi sono netti e niente parte da solo.

## Checklist

- [x] Regola dei tre secondi: sipario grande, nome, «Prosa, danza e spettacoli per bambini»
- [x] Desktop, schermo largo, tavoletta, telefono; mouse, tocco e tastiera (nel browser di prova)
- [x] Movimento ridotto, pagina senza WebGL e senza JavaScript, rete lenta
- [x] Video in piano sequenza (`scripts/check-video.sh`, vedi `media/MEDIA.md`)
- [x] Spettacoli e date di fantasia, dichiarati nel piede; nessun prezzo, indirizzo, autore o compagnia; `noindex`; modulo di prova che non invia nulla
- [ ] Prova su telefoni veri e Safari
- [ ] Fluidità misurata su una scheda grafica vera (qui il WebGL era emulato)

## File del sito precedente

Non sono più richiamati e non sono stati cancellati: `dati.js`, `posti.js`, `scena.js`, `sipario.js`, `media/apertura.webp`, `media/apertura-m.webp`, `media/attore.webp`, `media/danza.webp`, `media/sala.webp`, `media/scena-*.webp`, `media/corde/`. Le licenze Envato di attore, danzatrice e corde sono nella versione precedente di questo README, in git.
