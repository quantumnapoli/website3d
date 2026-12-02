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

## Concept

- **Idea portante**: il pallone nasce da uno sciame di particelle, si dissolve con un bordo che brucia in ciano e le stesse particelle ridisegnano il profilo del Vesuvio esattamente sopra la foto del Golfo; poi diventano l'anello di luce su cui ruota la rosa.
- **Prodotto eroe**: il pallone (shader procedurale: cuoio granulato, cuciture, rim ciano).
- **Particelle**: 9.000 (3.600 mobile), morph caos → pallone → Vesuvio (con scintille dal cratere) → anello.
- **Transizioni**: taglio diagonale sul parquet (clip-path), iris circolare sulla curva.
- **Palette e font**: navy #040b1c, ciano #22d3f5, bianco; Barlow Condensed 900 italic + Barlow.
- **Call to action**: sì — "Biglietti" in nav, "Acquista i biglietti" in hero e partita, tutte verso il sito ufficiale.

## Media (Higgsfield, gpt_image_2_6_flare, 5 immagini, ~11 crediti, nessun video su richiesta)

gulf (16:9), gulf-v (9:16), arena, crowd (+ una sagoma anonima, poi sostituita dalle foto ufficiali).

## Checklist

- [x] Nessun video (richiesta del committente: vince sul PROMPT-BASE)
- [x] Scena Three.js narrativa con camera movement (dolly, crane)
- [x] Parallax multilivello (fondali, particelle, testo, puntatore)
- [x] Morphing (pallone → Vesuvio → anello)
- [x] Transizioni non banali (dissolvenza a bordo luminoso, wipe diagonale, iris)
- [x] Reveal tipografici (char reveal, letter shuffle sul nome)
- [x] Sezioni pinned (hero, rosa)
- [x] Illuminazione dinamica (luce chiave che ruota con lo scroll)
- [x] Effetti particellari
- [x] Microinterazioni (cursore, magnetic, tilt, drag/swipe sul carosello)
- [x] Zero errori in console (`scripts/test-sites.mjs` PASS desktop e mobile)
- [x] Foto ufficiali dei giocatori (card a tre piani: il giocatore esce dalla cornice; posa col pallone sulla card attiva) e logo ufficiale
