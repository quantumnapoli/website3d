# Pastificio Serrapiana: trafila la tua pasta

Collezione Vol. 05 (`docs/COLLECTION-VOL5.md`), categoria **pastificio**. Marchio di fantasia.

## Prompt del progetto (testuale)

> procedi con i prossimi siti ispirati a scrolltide
>
> Allora, fammi 10 siti con la stessa idea, cioè avere comunque una La categoria di riferimento è un marchio inventato in cui poi possiamo trovare dei competitor, cioè delle aziende che fanno questa cosa, e cercare di fare dei video di riferimento.

Riga del sito nella collezione: «Pasta di semola di grano duro, trafilata al bronzo ed essiccata lentamente.» · «Sceglie la trafila e fa uscire la pasta, poi la taglia».

## Dati

- **Brand**: Pastificio Serrapiana (inventato). **Settore**: `food`. **Sito ufficiale**: nessuno.
- **Obiettivo**: far capire in tre secondi che è un pastificio e che cosa vende; poi formati, processo, ricette, forniture.
- **Dati veri sul marchio**: nessuno. Non ci sono prezzi, sedi, premi, certificazioni, anni o numeri. Non si nominano IGP né località.
- **Informazioni generali di settore**: ordine del processo, differenza tra bronzo e teflon, minuti di cottura e dosi sono conoscenza comune di cucina, scritti come indicazione.

## Concorrenti

I siti ufficiali **non si sono aperti** da questo ambiente (rete limitata: `www.pastamancini.com`, `www.pastarummo.it`, `www.pasta-garofalo.com`).
Il confronto si basa sui **riassunti dei risultati di ricerca**, non sulla lettura delle pagine né sulla visione del loro design. Da rifare con la rete aperta.

| Marchio | Cosa comunica (dai risultati di ricerca) | Cosa facciamo noi | Fonti citate dalla ricerca |
|---|---|---|---|
| Pasta Mancini | Grano proprio, semola e acqua, trafile di bronzo, essiccazione lenta a bassa temperatura con ore e gradi, molti formati | Processo in cinque passi, senza ore e gradi perché il marchio è inventato | pastamancini.com/en/?p=997, catalogo regali PDF, gamberorosso.it |
| Rummo | Metodo di lavorazione lenta, tenuta in cottura, ruvidità che trattiene il sugo, canale professionale | «Per ristoranti e botteghe» e confronto liscia/ruvida che si prova con la lente | foodweb.it, hospitalitymagazine.com.au, lapa.ch |
| Garofalo | Scheda per formato: pasta corta o lunga, superficie, minuti di cottura, piatto tradizionale | Dodici formati con filtro, minuti e sughi | pasta-garofalo.com/uk/?p=307, ?p=311, ?p=472 |

Nessun testo, immagine o impaginazione ripresi. I loro nomi non compaiono nella pagina.

## Concept

- **Frase**: «Pasta di semola di grano duro, trafilata al bronzo ed essiccata lentamente».
- **Prodotto eroe**: la pasta che esce dalla trafila, prima nel video, poi tra le mani del visitatore.
- **Particelle**: semola in controluce (canvas nella hero, punti WebGL a ogni taglio).
- **Trasformazione**: il film si chiude in un foro rotondo e dietro c'è il disco vero; la conchiglia si chiude dopo il taglio; il fusillo si avvita mentre esce.
- **Palette**: semola `#fdf8ea`, grano `#f3c04b`, bronzo `#87501a`, carta da zucchero `#3a5570` / `#22384e` / `#cddbe4`, testo `#1b2d3f`.
- **Font**: Ysabeau Office (una sola famiglia, pesi 300-600).
- **CTA**: «Guarda i formati» e «Trafila la tua pasta» in apertura, «Chiedi una fornitura» nelle forniture. Il modulo è dimostrativo.

## Storyboard

| # | Scena | Scroll | 3D / video | Transizione |
|---|---|---|---|---|
| 1 | Apertura | 135vh | Video MAGI-2: fermo in un lento avanti e indietro, poi in scrub; sei formati in volo su tre piani, semola | Il film si stringe in un cerchio |
| 2 | Trafila la tua pasta | ferma sotto il film | Three.js: sei dischi, pasta parametrica, coltello, fisica, telaio che si cambia quando è pieno | Entra la carta blu |
| 3 | I formati | parete di 12 | Render su carta blu, filtro con riordino animato | Taglio netto |
| 4 | Come la facciamo | fissata, 3,4 schermi | Cinque quadri che salgono uno sull'altro, uno spaghetto segna l'avanzamento | Maschera inset |
| 5 | Perché il bronzo | libera | Lente trascinabile: liscia e ruvida con lo stesso sugo | |
| 6 | Tre ricette | libera | Piatti in render, dosi che seguono le persone (1-12) | Le foto si aprono con lo scroll |
| 7 | Ristoranti e botteghe, contatto | libera | Pacchi in carta blu, modulo dimostrativo | |

## Il gesto

- Mouse e dito: tenere premuto sulla scena fa uscire la pasta, un tocco breve la taglia. `touch-action: pan-y`: lo scroll verticale resta libero.
- Tastiera: dischi come gruppo radio (frecce), pulsanti veri «Tieni premuto» (spazio o invio tenuti; un clic singolo trafila per 0,9 s) e «Taglia».
- La lunghezza cambia il nome: rigatone corto = mezze maniche, pacchero corto = calamarata, conchiglia lunga = conchiglione. Con nome, minuti e sugo.
- Chi scorre e basta vede uscire e cadere una prima infornata da sola.
- Codice: `pasta.js` (profili, geometria, shader, bronzo), `trafila.js` (scena, fisica a sfere rigide, telaio), `main.js` (regia).

## Media

- **Video**: MAGI-2, 6,16 s, piano sequenza, girato dal subagente video. `hero.mp4` 1600x900, `hero-mobile.mp4` 720x1280, ogni fotogramma chiave. `check-video` senza tagli né testi (esito riportato da chi l'ha girato).
- **Immagini** `c-`, `d-`, `v-`, `p-`, `b-`, `r-`: render originali in Blender Cycles 5.3 (geometria nostra, stessi profili della trafila), nessuna generazione AI e nessun acquisto. `p-trafila.webp` è un fotogramma del video.

## Audio (Envato Elements, royalty-free, licenze intestate al progetto, 23/12/2026)

- Musica «Italy» di GentleJammers, https://app.envato.com/music/1a75249d-6505-4181-9999-d64f9532d782, licenza `fed408a4-baca-4fa2-b0b3-a4ce653fae3d`. Volume 0,15.
- Effetto «Dry Penne Pasta Cascading Into Pot 1» di MountainAudio, https://app.envato.com/sound-effects/33049259-5032-456a-a8cd-2befe585cd07, licenza `013e37b6-4c37-4cb7-a824-f15947a04d9b`. Suona quando i pezzi toccano il telaio.

## Verifiche

- [x] Prima schermata capita in tre secondi (desktop 1280x720 e 1440x900, mobile 390x844)
- [x] Frase della prima schermata approvata nel brief della collezione
- [x] Video in piano sequenza, senza testo dentro
- [x] Gesto provato con eventi veri di mouse, tocco e tastiera; lo scroll verticale parte anche dal canvas
- [x] `prefers-reduced-motion` e assenza di WebGL (`?nowebgl`): il disco scelto cambia foto, minuti e sugo
- [x] Console senza errori, nessuno scroll orizzontale, `noindex`, nota in fondo alla pagina
- [ ] Prova su telefoni veri
- [x] `scripts/test-sites.mjs --only=serrapiana`: PASS su desktop e mobile

## Autovalutazione

- **Forte**: apertura (pasta e bronzo leggibili subito), il gesto con la lunghezza che cambia nome e sugo, la parete dei formati.
- **Meno forte**: la pasta in tempo reale è più grafica di quella del video; nel passaggio tra i due la differenza si vede. Nella pila i pezzi rigidi possono compenetrarsi un poco.
- **Da sapere**: gli spaghetti sul telaio restano dritti e corti rispetto al vero (massimo circa 25 cm). Le immagini di processo e ricette sono render, non fotografie.

## Non verificato

- Siti dei concorrenti: non aperti (vedi sopra).
- Fluidità su dispositivi reali: qui il rendering è solo software e la macchina era condivisa, quindi nessuna misura di fotogrammi al secondo è attendibile.
- Ascolto della musica e dell'effetto: verificato che partano, non il risultato all'orecchio.
- Minuti di cottura e dosi: indicativi, non provati in cucina.
