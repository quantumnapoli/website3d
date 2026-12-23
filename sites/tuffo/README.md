# Concept Coca-Cola (non ufficiale): le lattine in 3D

La cartella e lo slug restano `tuffo` (prima era un marchio di fantasia, TUFFO). Contenuti, marchio e grafica sono cambiati.

## Prompt del progetto

Prompt della prima versione (testuale):

> si può rifare uguale? ma mi dici come sono fatte le lattine?
> e il tuffo nell'acqua lo riusciamo a fare uguale?
> si (cioè: brand di fantasia dichiarato, due gusti di colore diverso, test del solo tuffo)

Prompt della seconda versione, 23/12/2026 (testuale, la parte che riguarda questo sito):

> Allora, tuffo, metterei Coca-Cola. A quel punto, trova le diverse lattine di Coca-Cola e cambia anche alcune cose grafiche,
> perché devi riadattare sia i colori sia le altre cose.

> Devi entrare nell'ottica che vendiamo siti wow che sono riconoscibili subito. Non possiamo scrivere frasi a cazzo.

> Però c'è sempre una hero fatta bene, dove gli elementi magari fluttuano e c'è una frase che ti fa capire di che stiamo parlando.

## Dati del progetto

- **Brand**: Coca-Cola, marchio VERO di The Coca-Cola Company. Concept dimostrativo indipendente, **non ufficiale**.
- **Settore**: `food` (bevande). Il sito **non è in `sites.json`**.
- **Obiettivo**: mostrare come si presenta una gamma di lattine con un sito 3D.
- **Informazioni verificate** (consultate il 23/12/2026):

| Fonte | URL | Cosa se ne ricava |
|---|---|---|
| Coca-Cola Italia, pagina del marchio | https://www.coca-cola.com/it/it/brands/coca-cola | le cinque varianti e l'aspetto delle lattine (grafica settembre 2026) |
| Wikimedia Commons, logo Coca-Cola | https://commons.wikimedia.org/wiki/File:Coca-Cola_logo.svg | tracciato vettoriale del marchio (fornito come `coca.svg`; URL della pagina file non ricontrollato) |

- **Materiali**: le foto delle lattine sono state usate solo come riferimento e **non sono nel sito**. Le etichette sono ridisegnate
  in canvas (`versioni.js`). Ritagli di ghiaccio e lime forniti dal committente, da cui derivano i cubetti singoli e le versioni sfocate.
- **Non inventato**: nessuno slogan attribuito al marchio, nessun prezzo, promozione, valore nutrizionale o codice a barre. Le
  righe descrittive dicono solo ciò che si legge nel nome e si vede sulla lattina. «zero calorie» compare solo sull'etichetta, perché
  fa parte della grafica reale.

## Vincoli per il marchio vero

- Nota completa in fondo alla pagina, nota breve nella hero, etichetta «Concept non ufficiale» sempre visibile in testata.
- `noindex, nofollow`; il titolo comincia con «Concept non ufficiale».
- Nessun modulo, raccolta dati, vendita, prezzo o link al sito ufficiale. La confezione da 12 è un gioco e lo dice.
- Prima di mostrarlo fuori da una presentazione serve l'autorizzazione del titolare del marchio.

## Concept

- **Idea portante**: la lattina si tuffa e a ogni tuffo cambia versione, e con lei il mondo intorno.
- **Prodotto eroe**: lattina slim 3D. Profilo rilevato dalle foto (diametro 1, altezza 2,69), coperchio, linguetta, condensa.
- **Transizione firma**: l'onda bianca del marchio, che attraversa lo schermo e porta il colore della sezione seguente.
- **Font**: Gloock (titoli e scritte delle etichette, vicino al serif morbido delle lattine 2026), Figtree (testi).
- **Colori**: rosso `#e4000f`, bianco, nero, oro `#d4b25c`, oro chiaro, lime `#93d500`.
- **Call to action**: no. Il finale ha solo «Torna alla prima».
- **Musica**: nessuna, per scelta. **Video**: nessuno, è tutto 3D in tempo reale (deroga già valida nella prima versione).

## Storyboard

| # | Scena | Scroll | 3D | Testo | Passaggio |
|---|---|---|---|---|---|
| 1 | Hero rossa | 0 | logo gigante dietro, lattina che cade e si tuffa, ghiaccio e gocce su più piani | «Le lattine Coca-Cola: cinque versioni, a ognuno la sua.» | l'onda sale e lascia il bianco |
| 2 | Cinque versioni | una schermata ciascuna | rosso/bianco, rosso/cola scura, oro/rosso, nero/oro, lime con i lime che cadono in acqua | nome e una riga | tuffo, il liquido riempie lo schermo |
| 3 | Dentro c'è la cola | pin | la cola sale con la schiuma e sommerge la lattina: ghiaccio, bollicine, luce ambrata | «Dentro c'è la cola.» | la cola se ne va verso l'alto |
| 4 | Com'è fatta | pin | la grafica si srotola, poi linguetta, coperchio, corpo e fondo si separano e si richiudono | didascalie generiche | onda rossa |
| 5 | Confronto | pin | cinque lattine su pavimento lucido; clic per avvicinarne una, trascinamento per girarla | nome e riga | onda bianca, le lattine salgono |
| 6 | Confezione da 12 | pin | scatola 3D con il bordo a onda: le lattine cadono dentro, il coperchio si chiude | contatori | onda rossa, la scatola esce |
| 7 | Finale | pin | le lattine piovono in acqua, galleggiano, affondano e ricadono | «Cinque lattine, tutte in acqua.» | nota sul marchio |

**Comandi**: selettore fisso dalla hero a «Com'è fatta» (a destra su desktop, in basso su mobile), swipe orizzontale, frecce ← →, Esc.
Con il mouse la lattina si afferra e si lascia cadere; un clic o un tocco la fa tuffare.

## File

- `versioni.js`: dati delle cinque versioni e disegno delle etichette.
- `scena.js`: shader (fondo con onda, acqua, cola), geometrie, scatola, schizzi.
- `main.js`: scroll, tuffo, interazioni, camera, tre passate di rendering.
- `media/`: logo, ghiaccio, lime, cinque miniature `lattina-*.webp` renderizzate dal modello 3D del sito, `thumb.jpg`.
- Test ripetibili: `__coca.stop(true)` ferma il ciclo, `__coca.avanti(secondi)` avanza la scena di passi fissi.

## Checklist

- [ ] Video di background: non previsto (deroga)
- [x] Scena Three.js narrativa con movimento di camera
- [x] Parallasse su più di tre piani
- [x] Trasformazioni: etichetta che si srotola, lattina che si scompone
- [x] Transizioni non banali (onda, liquido, cola)
- [x] Reveal tipografici, sezioni fissate, luce che cambia per scena, particelle, microinterazioni
- [x] `prefers-reduced-motion` (niente tuffi né pioggia) e versione statica senza WebGL
- [x] DPR massimo 1.5 (1.25 su mobile), tetto di dodici lattine in scena
- [x] Zero errori in console e zero 404 su 1440×900 e 390×844, scroll completo, nessuno scorrimento orizzontale (script equivalente a `test-sites.mjs`)
- [x] Screenshot desktop e mobile guardati uno per uno
- [ ] 60 FPS su GPU reale: **non verificato**, solo rendering software

## Stato e note

- **Autovalutazione**: 9/10 per riconoscibilità (nome, prodotto e colori si leggono subito) e fedeltà delle etichette. Punti deboli: con
  il logo gigante la lattina copre in parte la «a» di Coca; il serif è simile, non identico a quello delle lattine; lo spicchio di
  lime è una mia versione semplificata.
- **Non verificato**: fluidità su GPU e telefoni reali, Safari, resa del tocco su dispositivo fisico.
- **Online**: https://tuffo-3d-concept.netlify.app mostrava la vecchia versione TUFFO. Questa non è stata pubblicata.
