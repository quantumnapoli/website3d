# VAGONE — Treno notte

> Collezione Vol. 04. Valgono anche `docs/COLLECTION-VOL4.md`, `docs/PROMPT-BASE.md` e `docs/BRIEF.md`.

## Prompt del progetto

Vale il prompt della collezione, riportato testuale in `docs/COLLECTION-VOL4.md`, più l'idea approvata dal committente:

> Il treno corre e si apre in sezione. Scegli la cabina, ci entri, e dal finestrino il paesaggio passa dal tramonto all'alba.

Nome: parola comune; nessun operatore con questo marchio trovato nella ricerca web del 22/12/2026.

## Dati del progetto

- **Brand**: VAGONE (di fantasia)
- **Settore**: travel (treno notte di lusso)
- **Informazioni verificate**: nessuna, il brand non esiste. Niente premi, clienti, indirizzi o numeri spacciati per veri.

## Concept

- **Idea portante**: lo scroll è la notte. Si parte alle 19:40 al tramonto e si arriva alle 07:12 all'alba; un orologio segna sempre l'ora.
- **Luce e colore**: bordeaux laccato, ottone, noce, lino; fuori, il cielo decide la tinta della pagina (tramonto, notte, alba). L'interfaccia è un biglietto ferroviario e un orario di stazione, non un sito di hotel di lusso.
- **Scena 1, video scrub** `media/treno.mp4`: il treno corre a picco sul mare. VAGONE enorme passa dietro o accanto al treno.
- **Scena 2, la sezione (il momento wow)**: un treno 3D costruito in codice corre di profilo da un bordo all'altro, con ruote, binari, lampi di luce dai finestrini e paesaggio in parallasse. Con lo scroll la fiancata **si solleva e si apre in sezione** e si vedono dentro le carrozze ammobiliate: cabina, ristorante, bar, corridoio. Si trascina il treno per scorrerlo; si tocca una carrozza per entrarci.
- **Scena 3, dentro**: le carrozze fotografiche `cabina`, `ristorante`, `bar` hanno il finestrino **trasparente**: dietro scorrono davvero, a più velocità, i paesaggi `tramonto`, `notte`, `alba` con pali, alberi e gallerie in primo piano (in galleria il vetro diventa nero e riflette l'interno). Camera che oscilla appena col treno, lampada che si accende e si spegne con un tocco, tendina che si abbassa trascinandola.
- **Le ore**: una linea ferroviaria con fermate di fantasia fa da navigazione.
- **Finale**: il biglietto. Si sceglie carrozza e posto e il biglietto si stampa, si trascina e si **oblitera** con un tocco (foro vero). Nessun prezzo e nessuna prenotazione reale.

## Materiali in `media/`

- `treno.mp4` (+ `treno-poster.jpg`, `treno-mobile.mp4`): video scrub, lo consegna il regista
- `cabina.webp`, `ristorante.webp`, `bar.webp`: 1920×1086 con finestrino trasparente. Riquadro del vetro (px): cabina x 476-1565 y 83-587; ristorante x 347-1572 y 89-596; bar x 396-1524 y 143-645
- `tramonto.webp`, `notte.webp`, `alba.webp`: panorami 21:9 (bordi non combacianti: specchiare o sfumare la giunta)

## Musica ed effetti (Envato Elements, licenza intestata al progetto VAGONE)

| file | titolo | autore | Envato | ID licenza |
|---|---|---|---|---|
| `music.mp3` (loop 168,20 s) | Jazz Noir | EvolvingVibes | [scheda](https://app.envato.com/music/aa0f7456-c853-4d1d-96b3-e646fd61ea47) | `8a0f0d22-1dac-4006-b8e3-97d161f7dab7` |
| `sfx-treno.mp3` (ambiente in loop, 51 s, tenerlo molto basso) | Old Train Riding Interior Loop | FxProSound | [scheda](https://app.envato.com/sound-effects/b7de2e58-c574-4fe5-927f-e2c4a72d6976) | `00466007-a26b-4c43-949a-077169c65097` |

## Storyboard, scelte tecniche, checklist, autovalutazione

### Storyboard

| ora | sezione | cosa succede |
|---|---|---|
| 19:40 | `#partenza` | Video in scrub. VAGONE sta dietro la scogliera e ne esce mentre l'inquadratura si apre sul mare: il titolo è ritagliato sul profilo del cielo del fotogramma corrente (`profilo.json`). |
| 19:56 | `#treno` | La locomotiva 3D entra da destra, attraversa lo schermo a pochi metri dalla camera e si porta via il video. La camera scende sul muso, "Undici ore e trentadue minuti". |
| 20:15 | `#treno` | Profilo. Le fiancate si alzano una dopo l'altra: corridoio, cabine, bar, ristorante. Il treno si trascina; toccando una carrozza la fiancata si chiude e la camera entra. |
| 21:05 | `#ristorante` | La camera passa dal finestrino 3D: dietro il vetro c'è già l'interno fotografico, allineato. Tramonto sul mare. |
| 00:40 | `#bar` | Galleria, poi notte. Le lampade si spengono e resta la luna. |
| 06:05 | `#cabina` | Galleria, poi la tendina si alza sull'alba. |
| 07:12 | `#arrivo` | Si esce dal finestrino, il treno rallenta, il biglietto esce dalla feritoia. Carrozza, posto, obliterazione con foro vero. |

Chi scorre soltanto vede tutto; ogni gesto (treno, lampada, tendina, biglietto) è in più.

### Scelte tecniche

- `treno.js`: treno costruito in codice, geometrie unite per materiale, ruote istanziate, luci interne in numero fisso che seguono la carrozza inquadrata. 61 draw call e circa 440.000 triangoli nella scena in sezione, 9 draw call dentro le carrozze.
- `paesaggio.js`: ogni panorama è diviso offline in tre piani (fermo, medio, vicino già mosso) che scorrono a velocità diverse in uno shader, con pali, fili e gallerie. La giunta del piano medio segue il percorso di minor differenza; il piano lontano è specchiato.
- Passaggio 3D/foto: la stanza è un piano 34 cm dietro la fiancata, con il finestrino della foto sovrapposto a quello 3D. Lo scambio avviene a vetro riflettente. Le tre stanze sono in fila, separate da paratie.
- Lampada e tendina sono calcolate nello shader: a lampada spenta la foto perde il caldo e prende la luce di fuori.
- Il video si scarica intero e si legge dalla memoria (blob): lo scrub funziona anche su server senza richieste a intervalli.
- DPR massimo 1,5 (1,25 su telefono), qualità adattiva, render fermo quando il canvas non si vede.
- `prefers-reduced-motion` o WebGL assente: pagina ferma con immagini, testi e biglietto funzionante.
- Parametri di prova: `?fermo` (niente inerzia né gallerie casuali), `?nowebgl`.

### File derivati e modifiche ai materiali

- `media/bar.webp` è stato ritoccato: tolti un residuo verde del ritaglio e trasparenze spurie sul banco.
- Ricavati dai materiali consegnati: `*-far/mid/near(-m).webp`, `t-*.jpg`, `t-profondita.png`, `profilo.json`. Sugli abeti di `alba-mid` sono state ripulite e ridisegnate alcune punte.
- `sezione.jpg` e `thumb.jpg` sono catture del sito.

### Checklist

- [x] Desktop 1280×720 e telefono 390×844 (emulato): ogni scena guardata in screenshot
- [x] Zero errori in console e zero 404, anche con `?nowebgl` e movimento ridotto
- [x] `scripts/test-sites.mjs --only=vagone`: PASS
- [x] Mouse: trascinamento, tocco su carrozza, tendina, lampada, biglietto forato e trascinato
- [x] Touch emulato: trascinamento orizzontale, scorrimento verticale sul treno non bloccato, tocco su carrozza, tendina, biglietto
- [x] Tastiera: frecce sul treno e sulla tendina, Invio sul biglietto
- [x] `noindex`, nota di fantasia, nessun prezzo, nessun traboccamento orizzontale
- [ ] Tocco diretto sul paralume nella foto (provato solo il pulsante "Lampada"); tendina su telefono non riprovata dopo lo spostamento finale dell'anello
- [ ] Fluidità su GPU vera e telefono vero
- [ ] Ascolto di musica e rumore del treno (verificato solo che l'audio si attivi e si spenga)
- [ ] Safari e Firefox

### Autovalutazione

Apertura 9, passaggio della locomotiva 8,5, sezione 9, ingresso dal finestrino 9, interni 9, biglietto 8,5, telefono 8,5.

Limiti: i test hanno usato una GPU software, quindi i 60 fps non sono misurati. La locomotiva vista da molto vicino ha superfici semplici. Nel cielo del tramonto, guardando a lungo, si può riconoscere la simmetria dello specchio. In verticale il treno si vede una carrozza alla volta e gli interni mostrano una parte della stanza. Il primo caricamento comprende il video (5,4 MB, 2,8 MB su telefono).

## Video

| clip | scena | prompt (sintesi) | durata | crediti | esito check-video | file |
|---|---|---|---|---|---|---|
| treno | 1, video scrub | Camera che affianca il treno bordeaux in corsa, scorre lungo i finestrini accesi, poi si allarga oltre la ringhiera e si apre sul mare al tramonto | 8,08 s, 202 fotogrammi, 25 fps | 20 | OK: nessun taglio, salto o dissolvenza; contact sheet guardato | `media/treno.mp4` (1600×900, 5,4 MB), `media/treno-mobile.mp4` (720×406, 2,8 MB), `media/treno-poster.jpg` |

MAGI-2, job `bc87649a-2301-4391-a603-1921525287af`, partenza dal job immagine `794d822a-408d-4b32-a399-87179e546ea6`. Tutti i fotogrammi sono chiave (all-intra), senza audio. Nessuna rigenerazione, 20 crediti in totale.
Ultimo fotogramma: tramonto viola e arancio (cielo, media `#845f76`), in basso mare e scogliera scuri (`#634142`); treno a sinistra, mare aperto a destra.
