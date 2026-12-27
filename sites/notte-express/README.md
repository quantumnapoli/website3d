# NOTTE EXPRESS: treno notte di lusso

> Collezione Vol. 04. Valgono anche `docs/COLLECTION-VOL4.md`, `docs/PROMPT-BASE.md` e `docs/BRIEF.md` (in particolare §13, regola dei tre secondi).
> La prima versione si chiamava VAGONE.

## Prompt del progetto

Vale il prompt della collezione, riportato testuale in `docs/COLLECTION-VOL4.md`, più l'idea approvata dal committente:

> Il treno corre e si apre in sezione. Scegli la cabina, ci entri, e dal finestrino il paesaggio passa dal tramonto all'alba.

## Prompt della seconda versione

Parole testuali del committente:

> Devi entrare nell'ottica che vendiamo siti wow che sono riconoscibili subito. Non possiamo scrivere frasi a cazzo. "il gelato si fa girando" no

> Poi anche i vagoni non si capiscono.

> Però c'è sempre una hero fatta bene, dove gli elementi magari fluttuano e c'è una frase che ti fa capire di che stiamo parlando.

## Dati del progetto

- **Brand**: NOTTE EXPRESS (di fantasia)
- **Settore**: travel (treno notte di lusso)
- **Informazioni verificate**: nessuna, il brand non esiste. Fermate, orari, cabine e servizi sono inventati e dichiarati tali in fondo alla pagina. Niente prezzi, premi, clienti, telefoni o indirizzi.
- **Nome**: non è stata rifatta una ricerca di marchi su «Notte Express» in questa versione.

## Concept

- **Cosa si capisce in tre secondi**: è un treno notte, si dorme in cabina privata, ci sono ristorante e bar, si parte alle 19:40 dal mare e si arriva alle 07:12 in montagna.
- **Idea portante**: gli oggetti che fluttuano nella hero sono quelli che troverai a bordo. Con lo scroll ognuno si posa sulla carrozza a cui appartiene, poi il treno si apre e si entra.
- **Luce e colore**: bordeaux laccato, ottone, noce, lino. Il cielo decide la tinta della pagina: tramonto, notte, alba.
- **Call to action**: «Scegli la cabina», che porta al confronto e poi al biglietto dimostrativo.

## Storyboard

| sezione | cosa succede |
|---|---|
| `#partenza` | Video in scrub del treno sul mare. Davanti fluttuano biglietto, chiave della cabina 21, lampada, valigia, campanello e tazza in 3D: seguono il puntatore, reagiscono al tocco. «Il treno notte con cabina privata, ristorante e bar», tratta e due pulsanti. |
| `#treno`, vista intera | La locomotiva attraversa lo schermo e porta via il video. «Com'è fatto il treno»: tutto il treno in una sola inquadratura, etichette numerate (locomotiva, 1 corridoio, 2 cabine, 3 bar, 4 ristorante), gli oggetti scendono sulle carrozze. |
| `#treno`, sezione | Di profilo le fiancate si alzano una dopo l'altra. Nome grande, una riga concreta, pulsante per entrare. In basso la mini mappa evidenzia la carrozza e si può toccare. |
| `#ristorante`, `#bar`, `#cabina` | Si passa dal finestrino e si è dentro, con il paesaggio che scorre. Lampada che si spegne e tendina che si abbassa. |
| `#viaggio` | Linea con sei fermate e orari; il trenino avanza e fuori si passa dal tramonto alla notte all'alba, attraverso gallerie. |
| `#cabine` | Confronto fra singola, doppia e suite con la pianta di ciascuna. Senza prezzi. |
| `#arrivo` | Il biglietto esce dalla feritoia con la sistemazione scelta e si oblitera con un tocco (foro vero). Dichiarato dimostrativo. |

## Scelte tecniche

- `oggetti.js`: i sei oggetti sono costruiti in codice e disegnati sullo stesso canvas dopo la scena principale.
- `treno.js`: treno in codice, geometrie unite per materiale. Rivista la locomotiva: giunti dei pannelli, rivetti, prese d'aria, vetri con cornice, tergicristalli, porta di cabina, griglia, respingenti, targa NE 712.
- `paesaggio.js`: ogni panorama è diviso in tre piani che scorrono a velocità diverse in uno shader. Il cielo resta specchiato, ma ora gira meno della camera così la giunta rimane fuori campo.
- Stanze: piano 34 cm dietro la fiancata, con il finestrino della foto sovrapposto a quello 3D.
- I salti lunghi (menu, pulsanti) passano per una porta che si chiude e si riapre, senza far scorrere tutta la pagina.
- **Fondi al 99,5%**: testata, menu, `#cabine` e piede non sono del tutto opachi di proposito. Con strati opachi sopra il canvas, il Chromium di prova (GPU software) ne ritagliava una fascia nella posizione speculare. Non rimetterli a tinta piena.
- DPR massimo 1,5 (1,25 su telefono), qualità adattiva, render fermo quando il canvas è coperto.
- `prefers-reduced-motion` o WebGL assente: pagina ferma con immagini, testi, confronto e biglietto funzionante.
- Parametri di prova: `?fermo` (niente inerzia né gallerie casuali), `?nowebgl`.

## Materiali in `media/`

- `treno.mp4` (+ `treno-poster.jpg`, `treno-mobile.mp4`): video scrub, lo consegna il regista
- `cabina.webp`, `ristorante.webp`, `bar.webp`: 1920×1086 con finestrino trasparente. Riquadro del vetro (px): cabina x 476-1565 y 83-587; ristorante x 347-1572 y 89-596; bar x 396-1524 y 143-645
- `tramonto.webp`, `notte.webp`, `alba.webp`: panorami 21:9 (bordi non combacianti: specchiare o sfumare la giunta)
- Ricavati dai materiali consegnati: `*-far/mid/near(-m).webp`, `t-*.jpg`, `t-profondita.png`. `bar.webp` è stato ritoccato (residui del ritaglio).
- Catture del sito: `oggetti.webp`, `treno-intero.jpg`, `sezione.jpg` (pagina ferma) e `thumb.jpg`.
- Nella seconda versione nessuna nuova generazione e nessun nuovo download.

## Musica ed effetti (Envato Elements)

Licenza intestata al progetto VAGONE, poi Notte Express.

| file | titolo | autore | Envato | ID licenza |
|---|---|---|---|---|
| `music.mp3` (loop 168,20 s) | Jazz Noir | EvolvingVibes | [scheda](https://app.envato.com/music/aa0f7456-c853-4d1d-96b3-e646fd61ea47) | `8a0f0d22-1dac-4006-b8e3-97d161f7dab7` |
| `sfx-treno.mp3` (ambiente in loop, 51 s, tenerlo molto basso) | Old Train Riding Interior Loop | FxProSound | [scheda](https://app.envato.com/sound-effects/b7de2e58-c574-4fe5-927f-e2c4a72d6976) | `00466007-a26b-4c43-949a-077169c65097` |

## Checklist

- [x] Desktop 1280×720, telefono 390×844 e, a campione, tablet verticale 820×1100 (emulati): scene guardate in screenshot
- [x] Nessun errore in console né 404; nessun traboccamento orizzontale
- [x] `scripts/test-sites.mjs --only=notte-express`: PASS
- [x] Mouse: trascinamento del treno, ingresso in cabina, tendina, lampada, scelta della suite, obliterazione
- [x] Touch emulato: lo scroll verticale non è bloccato né sulla hero né sul treno; menu, mappa, ingresso, tendina, lampada, biglietto
- [x] Tastiera: freccia sul treno (desktop), frecce sulla tendina e Invio sul biglietto (telefono emulato)
- [x] `?nowebgl` e movimento ridotto: pagina ferma completa
- [x] `noindex`, nota di fantasia, nessun prezzo
- [ ] Clic sulla mini mappa con il mouse: non riprovato in questa versione
- [ ] Fluidità su GPU vera e telefono vero
- [ ] Ascolto di musica e rumore del treno
- [ ] Safari e Firefox

## Autovalutazione

Hero 9, vista intera del treno 8,5, sezione 9, interni 9, viaggio 8,5, scelta della cabina 8, biglietto 8,5, telefono 8,5.

Limiti: le prove hanno usato una GPU software, quindi i 60 fps non sono misurati. Su desktop le etichette di bar e ristorante sono vicine fra loro, perché la coda del treno è lontana. In verticale il treno aperto si vede una carrozza alla volta e gli interni mostrano una parte della stanza. Fra 761 e 1100 px di larghezza la testata mostra solo il pulsante «Scegli la cabina»; i collegamenti alle sezioni sono nel piede. Il primo caricamento comprende il video (5,4 MB, 2,8 MB su telefono).

## Video

| clip | scena | prompt (sintesi) | durata | crediti | esito check-video | file |
|---|---|---|---|---|---|---|
| treno | 1, video scrub | Camera che affianca il treno bordeaux in corsa, scorre lungo i finestrini accesi, poi si allarga oltre la ringhiera e si apre sul mare al tramonto | 8,08 s, 202 fotogrammi, 25 fps | 20 | OK: nessun taglio, salto o dissolvenza; contact sheet guardato | `media/treno.mp4` (1600×900, 5,4 MB), `media/treno-mobile.mp4` (720×406, 2,8 MB), `media/treno-poster.jpg` |

MAGI-2, job `bc87649a-2301-4391-a603-1921525287af`, partenza dal job immagine `794d822a-408d-4b32-a399-87179e546ea6`. Tutti i fotogrammi sono chiave (all-intra), senza audio. Nessuna rigenerazione, 20 crediti in totale.
Ultimo fotogramma: tramonto viola e arancio (cielo, media `#845f76`), in basso mare e scogliera scuri (`#634142`); treno a sinistra, mare aperto a destra.
