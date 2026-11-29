# Caffè ACO — THE COFFEE VOYAGE · creative brief

![moodboard](moodboard.jpg)

## Insight
Il brief chiede "un viaggio cinematografico dal porto di Genova alla tazzina" e impone di verificare il legame con Genova.
La verifica ha dato il miglior regalo possibile: **il legame esiste ed è biografico**. Il fondatore, Stefano "Nino" Carosio, negli
anni '30 passava le estati a Genova dai cugini e lì scoprì la torrefazione: il porto, le navi "da mondi lontani", i sacchi di iuta
impilati, i chicchi verdi che diventano marroni, l'espresso che scende dalla macchina. **I sei beat dello storyboard del committente
coincidono con le frasi del racconto ufficiale dell'azienda.** Il film non racconta una filiera commerciale (non documentata):
racconta il ricordo che ha generato la torrefazione di Ovada nel 1983.

## Concept
**The Coffee Voyage — il diario di bordo di un sogno.** L'esperienza è un documentario marittimo che diventa luce di torrefazione:
si parte all'alba, nella nebbia fredda del porto, si segue un sacco di iuta, si entra in torrefazione e la luce vira dal blu (5600 K)
all'ambra (3200 K), fino alla tazzina e ai pack ufficiali. Ogni didascalia è una frase del brand, annotata come in un logbook.

## Direzione artistica
- **Cinematografia**: documentario marittimo, luce naturale fredda → calda; nebbia, gru, acciaio bagnato, cime, iuta.
- **Grafica**: carta nautica e diario di bordo — linee batimetriche sottili, rotta tratteggiata (pianificata) e rotta piena (percorsa),
  waypoint numerati, timbri ad inchiostro ruggine, coordinate in mono, timecode del film.
- **Prodotto come segnaletica**: i colori dei pack reali (Bar cremisi, Extrabar rame, 100% Arabica oro, Decaffeinato azzurro)
  diventano le bandiere dei "colli" del manifesto di carico; il marrone del logo ACO chiude le CTA.
- **Tipografia**: Archivo (grotesk tecnico con asse di larghezza: espanso nei titoli, condensato nella citazione finale) +
  IBM Plex Mono per coordinate, tappe e note da logbook.

## Momenti cinematici (≥ 3)
1. **Partenza** — hero pinnata (≈ 6,5 schermate): sequenza CGI di 15 s scrubbata dallo scroll (180 fotogrammi desktop, 150 mobile
   verticali), nebbia in parallasse, grading che passa da freddo a caldo, 6 didascalie-tappa sincronizzate, timecode e tacche; in
   chiusura compositing dei packshot ufficiali (Bar, Extrabar, 100% Arabica) che emergono sull'ultimo fotogramma.
2. **Diario di bordo** — viaggio orizzontale pinnato: la rotta SVG si disegna con lo scroll (stroke-dashoffset), un segnavia a
   forma di prua la percorre, i waypoint si accendono, le immagini scorrono in parallasse nei loro oblò, timbri "GENOVA · ANNI '30" e
   "OVADA · 1983".
3. **Arrivo in torrefazione** — pin con "porta" che si apre (clip-path da fessura a pieno schermo) sulla foto ufficiale della vasca di
   raffreddamento, luce che vira (variabile CSS `--warm` scrubbata), termometro colore 5600 K → 3200 K.
4. **Manifesto di carico** — oblò sticky che ruota con lo scroll e imbarca il pack ufficiale della miscela attiva (cambio con
   transizione), anello colorato con la segnaletica del pack; poi il manifesto filtrabile dei 17 colli rimanenti.
5. Mondo Bar con collage in parallasse multilivello; "Con il tuo logo" con titolo in carrellata orizzontale e reveal circolare.

## Tono di voce
Sobrio, artigiano, documentaristico. Le frasi del brand sono citate tra virgolette o parafrasate senza cambiarne il senso; la voce del
concept si limita a "segnaletica" (tappe, colli, approdo).

## Cosa resta fuori (per onestà)
Nessuna rotta, nave, fornitore o origine del crudo; nessun impianto attribuito; nessun premio oltre alla "Gold Medal 2020" indicata
dal brand; vending non documentato quindi assente.

## Moodboard
`moodboard.jpg`: riga 1 keyframe CGI generati (Higgsfield GPT Image 2.6 Flare), riga 2 fotografie ufficiali caffeaco.it (tostatrice,
iuta, crudo/tostato, magazzino, raffreddamento), riga 3 packaging ufficiale e logo 2025; in basso la palette.
