# Napoli Basket — Il basket è Napoli

## Prompt del progetto

> Creiamo le live intro, diciamo due o tre sezioni per Napoli Basket. L'idea è fare una cosa del genere, ma gli effetti devono essere straordinari.
>
> Non generare video; utilizza XSplit eventualmente solo per le immagini se serve. Le immagini dei giocatori non so dove le puoi trovare, perché il sito attualmente non si vede. Se ti serve qualcosa, mi fai delle domande. I crediti da spendere su InVideo Studio in totale sono meno di 50.

(Riferimento visivo: mockup fornito dal committente — hero "Il basket è Napoli", barra prossima partita, quick link, carosello "La rosa", barra stagione.)

Risposte del committente: immagini con Higgsfield (solo immagini, < 50 crediti); logo e dati partita a segnaposto; foto giocatori da cercare online
(sito ufficiale: https://www.napolibasketball.com/en/roster-maschile, al momento non raggiungibile dal container).

## Dati del progetto

- **Brand**: Napoli Basket (Napoli Basketball)
- **Settore**: `sport`
- **Sito ufficiale**: https://www.napolibasketball.com/
- **Materiali ufficiali** (scaricati da napolibasketball.com il 2/12/2026): logo SVG in `media/brand/logo.svg`, 13 foto scontornate dei giocatori in due pose in `media/players/` (originali in `raw/napolibasket/official/`).
- **Informazioni verificate**: rosa 2026/27, numeri, ruoli e nazionalità dalla pagina ufficiale "Men's Roster"; capitano e palazzetto (PalaBarbuto) da Wikipedia; LBA Serie A.
- **Segnaposto dichiarati**: avversario, data e ora della prossima partita.

## Concept (v2, fedele al mockup del committente)

- **Hero**: titolo "Il basket è Napoli" a sinistra, tre giocatori a destra davanti al Golfo, tagli di luce diagonali.
  Ogni giocatore si accende prima come contorno neon della sagoma (canvas 2D dal canale alfa), poi esce dal contorno
  con una maschera che sale. Parallasse al puntatore su desktop; da mobile i giocatori occupano la metà bassa con i due
  pulsanti in fondo.
- **Prossima partita**: barra del mockup (LBA, stemmi, data e luogo, countdown, CTA) + 4 accessi rapidi.
  La partita è inventata su richiesta del committente.
- **Intermezzo**: lo sciame di particelle forma il pallone (shader procedurale), che si dissolve e ridisegna il Vesuvio
  sulla foto del Golfo ("Una città. Una squadra.").
- **La rosa**: card grande al centro, laterali appena visibili (in neon, oscurate). La card attiva si costruisce
  (bordo che si disegna), il neon traccia la sagoma, poi esce il giocatore dietro una linea di scansione.
  Foto 1 ↔ foto 2 ogni ~3 s (o al tocco) con la stessa linea di scansione, mai un taglio secco.
  Frecce, swipe, trascinamento e tastiera.
- **Card in 3D**: ogni card è un palco a piani (fondo, numero, giocatore, velatura, nome a quote diverse, `translateZ`);
  il giocatore esce dalla cornice in alto e ai lati e viene avanti; la card si inclina col mouse (da touch oscilla piano).
- **Modal "Vedi tutta la rosa"**: tutte le 13 card, ognuna si costruisce quando entra in vista; hover/tocco = cambio foto.
- **La rosa in numeri**: contatori e campo disegnato allo scroll con i giocatori per ruolo, filtrabili (dati da `players.js`).
- **La casa (PalaBarbuto)**: racconto orizzontale della serata guidato dallo scroll, con CTA biglietti e abbonamenti.
- **Palette e font**: navy #040b1c, ciano #2bbcf0, bianco; Barlow Condensed 900 italic + Barlow.
- **Call to action**: sì — "Biglietti" in nav, "Acquista i biglietti" in hero e partita, tutte verso il sito ufficiale.

## Media (Higgsfield, gpt_image_2_6_flare, 5 immagini, ~11 crediti, nessun video su richiesta)

gulf (16:9), gulf-v (9:16), crowd (arena e sagoma anonima generate e poi scartate).

## Checklist

- [x] Nessun video (richiesta del committente: vince sul PROMPT-BASE)
- [x] Scena Three.js narrativa con camera movement (dolly, crane)
- [x] Parallax multilivello (fondali, particelle, testo, puntatore)
- [x] Morphing (pallone → Vesuvio)
- [x] Transizioni non banali (neon → giocatore, scanner tra le foto, dissolvenza a bordo luminoso, iris)
- [x] Reveal tipografici (char reveal)
- [x] Sezioni pinned (intermezzo del pallone)
- [x] Illuminazione dinamica (luce chiave che ruota con lo scroll)
- [x] Effetti particellari
- [x] Microinterazioni (cursore, magnetic, tilt, swipe/drag/tastiera sulla rosa)
- [x] Zero errori in console (`scripts/test-sites.mjs` PASS desktop e mobile)
- [x] Foto ufficiali dei giocatori (card DOM: il giocatore esce dalla cornice; foto 1 ↔ foto 2 con scanner) e logo ufficiale
