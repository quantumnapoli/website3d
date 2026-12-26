# Bottega Tonda: tre personaggi su una ruota di colore

Replica, per disegno ed effetto, del riferimento n. 306 scelto dal committente (vedi `docs/REPLICHE.md`).

## Prompt del progetto

> Mi dai la lista di tutti i video di questi siti? Mi scarichi e io ti dico quale voglio replicare e tu li replichi uguali.
> Perché la differenza sta anche nel design: se tu compri gli effetti, ma non compri il design, la roba che fai fa cagare.
> […] questo è meraviglioso l'effetto , ma devi copiare anche il design

> ma nooo, non dovevi fare gli stessi elementi proprio, doveva essere l'immagine figa con lo sfondo unico, ma non puoi fare anche
> gli stessi personaggi

> Anima questi tre

## Dati del progetto

- **Brand**: Bottega Tonda, di fantasia. Nessun dato reale, nessun recapito.
- **Settore**: `design`
- **Materiali forniti**: solo il video di riferimento, che resta fuori dalla repo.
- **Che cosa è uguale**: impaginazione, misure e peso dei testi, titolo gigante in basso a sinistra, bollo che gira, sfondo a tinta
  unica per personaggio, tempi della ruota, taglio dritto tra i pannelli, lettere che escono in alto e rientrano dal basso.
- **Che cosa è nostro**: nome, testi in italiano, codice, i tre personaggi (Nonna Turbo, Fior di mare, Mangianastri), i colori,
  la versione per telefono.

## Come è fatto

- `style.css`: ogni misura è in `--u`, un pixel del riferimento (1440 × 960).
- `main.js`: lo scroll muove un solo numero. Angolo dei pannelli, taglio, giravolta e lettere sono curve misurate sul riferimento,
  in secondi, e si ripercorrono in avanti e indietro. La pista ha quattro passaggi: da ferma si ricuce su sé stessa, quindi il giro
  non finisce mai.
- `ruota.js`: uno shader WebGL2, senza Three.js. Disegna i due pannelli che si danno il cambio e la scia. Parete e pavimento sono
  una striscia di colore prolungata oltre i bordi, perciò la scena riempie qualunque finestra, anche inclinata di 90°.
- `media/<nome>/`: 30 fotogrammi della giravolta, da profilo a posa di riposo. All'ingresso scorrono in avanti, all'uscita
  all'indietro. I file con la `m` sono per il telefono. `media/<nome>.mp4` è il ciclo di riposo.
- `?fermo=1.1&da=0` blocca il passaggio a quel secondo del riferimento, partendo dal personaggio 0, 1 o 2.

## Comandi

Scroll, swipe, bollo, freccia a schermo, tasti freccia, pagina e spazio. La nota musicale accende il soffio dei passaggi.

## Immagini e video

Generati con l'approvazione del committente su due servizi diversi da Higgsfield, per ragioni di crediti.

| clip | scena | modello | durata | crediti | check-video | file |
|---|---|---|---|---|---|---|
| pose | 3 pose di riposo e 3 di profilo, più i personaggi scartati | gpt-image-2.5-sunburst su ElevenLabs | | 1.823 ElevenLabs | | `<nome>.webp` |
| nonna-giro | da profilo a tre quarti, pugno in aria | HappyWan Prime su HeyGen | 3 s | 21 HeyGen | segnala un salto: è il braccio veloce, controllato fotogramma per fotogramma | `nonna/` |
| palombaro-giro | si volta e tende la mano | HappyWan Prime su HeyGen | 3 s | 21 HeyGen | ok | `palombaro/` |
| robot-giro | piroetta sul pattino | HappyWan Prime su HeyGen | 3 s | 21 HeyGen | ok | `robot/` |
| riposo × 3 | ciclo che parte e finisce sulla stessa posa | Seedance 2.6 Flash su HeyGen | 5 s | 45 HeyGen in tutto | ok | `<nome>.mp4` |

Lavorazione: figura separata dallo sfondo, colore del fondo pareggiato in ogni fotogramma, giallo del robot portato ad ambra perché
i testi bianchi si leggano, fotogrammi scelti a passi di movimento uguali.

## Deroghe a `docs/PROMPT-BASE.md`

Il riferimento è una sola schermata: niente particelle o capitoli aggiunti, perché la richiesta è "uguale".

## Verifiche

- [x] Confronto affiancato con il riferimento a 1440 × 960 in dieci istanti del passaggio
- [x] `scripts/test-sites.mjs --only=bottegatonda`
- [x] Rotella, swipe, bollo, freccia, tastiera, giro infinito nei due versi, schede, movimento ridotto, pagina senza WebGL
- [x] 390 × 844, 360 × 640, 844 × 390, 768 × 1024, 1920 × 1080, 2560 × 1080
- [ ] Fluidità su un telefono e su una scheda grafica veri (il browser di prova disegna via software)
