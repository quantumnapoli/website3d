# Solelargo — una giornata di sole vista dall'alto

Sito n. 28 della sesta collezione. Marchio di fantasia, concept dimostrativo.

## Prompt del progetto

> Il tuo sito è il n. 28: slug `solelargo`, i pannelli solari (…nome da verificare sul web prima di partire). Nessun render finale:
> la coda è piena. Usa foto e riprese vere Envato (massimo 2 video e 3 foto, meglio una ripresa aerea vera di tetto o campo con
> pannelli) e WebGL per luce, riflessi e ombre. Scena forte: il sole attraversa la pagina con lo scroll e la luce si riflette davvero
> sui pannelli, che accendono la casa. Gesto: sposti il sole (mouse, dito, tastiera) o posi i pannelli sul tetto e vedi quanta energia
> arriva, con numeri dichiarati dimostrativi. Sezioni concrete: impianti per casa, azienda e agricoltura, batterie, colonnina per
> l'auto, come si svolge il lavoro dal sopralluogo all'allaccio, manutenzione, preventivo. Nessuna promessa di risparmio, incentivo o
> percentuale inventata: se citi norme, solo verificate e con la data. Tendalucciola ha già il passaggio giorno-notte su foto fissa:
> distinguiti. Luminoso, moderno, per niente «azienda energia generica» verde e blu.

## Dati del progetto

- **Brand**: Solelargo, nome di fantasia. Due ricerche web il 24/12/2026 non hanno trovato omonimi nel fotovoltaico; non è una verifica di marchio.
- **Settore** (`sector`): `energy`
- **Pubblico**: famiglie, aziende e aziende agricole che valutano un impianto.
- **Informazioni verificate**: la sola norma citata, D.M. 22 gennaio 2008 n. 37, art. 7 (dichiarazione di conformità consegnata a fine
  lavori), riscontrata nei risultati di ricerca di fonti camerali e universitarie, senza aprire il testo integrale.
- **Da far confermare a un tecnico**: 7,4 kW monofase e 22 kW trifase, valori comuni per le colonnine, scritti senza una fonte aperta.
- **Numeri dimostrativi**: 440 W per modulo, 14% di perdite, cielo sereno, 43° nord, ora solare. La stima del modulo usa 1.200 kWh
  l'anno per kWp ed è dichiarata come esempio nella pagina.

## Concept

- **Idea portante**: tutta la pagina è una giornata vista dall'alto. Il sole va da est (sinistra) a ovest (destra) mentre si scorre;
  le ombre della casa, dei fogli e perfino del nome girano con lui. A sera i lucernari e le finestre si accendono.
- **Come funziona**: la foto aerea della casa dà colore e materia. Una mappa del rilievo (altezze e inclinazione delle falde, ricavate
  a mano dalla foto) permette a WebGL di calcolare ombre portate, luce sulle falde e riflesso sui moduli in tempo reale.
- **Semplificazione**: posizione del sole e ombre seguono la trigonometria solare; la direzione del solo *riflesso* sui vetri è
  compressa, altrimenti il lampo si vedrebbe dall'alto per pochi minuti al giorno.
- **Differenza da Tendalucciola**: lì il passaggio giorno-notte è su una foto fissa; qui è un'illuminazione calcolata, con ombre che si
  spostano e che il visitatore comanda.
- **Palette**: notte `#14172b`, bianco `#ffffff`, sole `#ffd23c`, pesca `#ffb887`; il resto lo mettono tegole e prato della foto.
- **Font**: TikTok Sans variabile (OFL, `fonts/OFL.txt`), larga nei titoli, normale nei testi, pesi 400 e 500.
- **Menu e pulsanti**: il menu è la linea di una meridiana con il sole che segna il punto; i pulsanti sono moduli con il riflesso che segue l'ora.
- **Call to action**: «Chiedi un sopralluogo», verso il modulo dimostrativo in fondo.

## Storyboard

| # | Scena | Che cosa succede | Transizione |
|---|---|---|---|
| 1 | Apertura, 8:15 | la falda sud si copre di moduli uno a uno, nome bianco sul prato con la sua ombra | la camera scende sul tetto |
| 2 | Casa, 10–11:30 | moduli a sud, poi est e ovest si posano mentre passano i fogli | la camera si allarga |
| 3 | Sposta il sole | il visitatore trascina il sole, sceglie mese e falde, legge kW e kWh | si entra dentro una cella |
| 4 | Azienda | le celle si aprono sulla ripresa dei tecnici, legata allo scroll | le celle girano su se stesse |
| 5 | Agricoltura | ripresa aerea di tetto e serre, legata allo scroll | le celle spariscono e scoprono il cortile |
| 6 | Auto, 17 | colonnina e cavo, tre modi di ricarica | il sole scende |
| 7 | Batterie, 18–20 | tramonto, la casa si accende | un'alba pesca riempie lo schermo |
| 8 | Lavori | sei passi collegati in serie, la corrente li accende | scorrimento |
| 9 | Manutenzione | la spazzola pulisce il pannello con lo scroll, oppure lo si pulisce col puntatore | torna il mattino |
| 10 | Preventivo | modulo dimostrativo, niente viene inviato | |

## Confronto con le aziende del settore

Le pagine di due siti del settore non erano raggiungibili da questo ambiente: il confronto si basa sui soli risultati di ricerca. Ne sono
venute le tappe del lavoro, i componenti elencati, il dimensionamento della colonnina e il ruolo della batteria. Di proposito mancano
promesse di risparmio e incentivi.

Fonti trovate per il D.M. 37/2008: Camere di Commercio, ANCE,
https://www.unipr.it/sites/default/files/2023-11/DM_37_2008.pdf.pdf ,
https://pnud.camcom.it/allegati/albi/installatori_requisiti_2024.pdf .

## Materiali Envato Elements (licenza intestata al progetto «Solelargo»)

| Uso | Titolo | Autore | Link | Licenza |
|---|---|---|---|---|
| casa (tutte le scene) | Aerial View of Suburban House with Green Lawn | bilanol | https://app.envato.com/photos/049078ef-8c20-4134-afa1-6b6c98659f8a | c88294e9-afe8-4cc3-ace3-f246a4b12b74 |
| azienda | Workers Install Solar Panels on Metal Roof | nrradmin | https://app.envato.com/stock-video/4e8e7d4b-024c-4895-bb6f-487512cbe25c | d309a178-bea1-4248-a33c-c5e6a8353bdc |
| agricoltura | Solar Panels on Rural House Roof: Birds Eye View | bedirhanakyz4 | https://app.envato.com/stock-video/84aedf2c-c404-4f83-b4ae-25d7c58bc183 | bc8acb56-1f62-41c4-9dcb-28b1fc432e16 |
| batterie | Modern Home Energy Storage System Installed on Brick Wall | StudioVK | https://app.envato.com/photos/4de48547-8160-4f44-9c6f-f14eed970d9f | 2c1f2fee-316e-4cfa-b339-cf71463ac5e1 |
| lavori | Professional Technician Installing Solar Panels on a Residential Roof | ederpaisan | https://app.envato.com/photos/3d914500-e0e1-4fd4-8291-bfd2c88fc9b5 | 9fc92aae-debf-49e9-b4fb-414cd86bae7c |

Ritocchi alla foto della casa: prato ricostruito dalla sua stessa erba, tolti recinto, giochi e due lucernari, vialetto prolungato a
destra. I pannelli su quella casa sono disegnati in WebGL. Nessun ritocco alle persone. Nessuna immagine generata, nessuna musica.
Entrambe le riprese passano `scripts/check-video.sh` (piano sequenza).

## File

- `scena.js` WebGL2 (rilievo, ombre, terreno, moduli); `mosaico.js` celle e fotogrammi; `sole.js` posizione del sole e potenza; `main.js` regia.
- `scripts/v6-render/solelargo/`: `base.py` e `comp.py` per foto e mappe.
- `media/fermo-*.webp`: schermate della scena, usate con movimento ridotto o senza WebGL.

## Checklist

- [x] Riprese vere legate allo scroll, piano sequenza, nessuna scritta aggiunta
- [x] Scena WebGL con movimento di camera, ombre e riflessi in tempo reale (deroga: WebGL2 diretto, senza Three.js)
- [x] Parallasse, sezioni fisse, transizioni diverse tra le scene
- [x] Gesto con mouse, dito e tastiera; lo scroll resta libero fuori dal sole
- [x] Movimento ridotto e assenza di WebGL: pagina completa con immagini fisse
- [x] `scripts/test-sites.mjs --only=solelargo`: PASS
- [x] Schermate a 1440×810, 1366×640, 1920×1080, 820×1180, 390×844
- [ ] Effetti particellari: non usati, il concept è la luce
- [ ] 60 FPS su dispositivi reali: non misurati (nell'ambiente di prova la grafica è solo software); la qualità si adatta da sola

## Stato e note

- Stato: completo, non pubblicato.
- Limite: i moduli sulla casa sono procedurali e, da molto vicino, si vede che sono disegnati.
