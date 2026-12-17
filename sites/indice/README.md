# Indice dei siti

Pagina unica e semplice che elenca tutti i concept pubblicati su Netlify (food, Vol. 02, immersive, caffè, calcio e sport, drink e altri), a schede con anteprima, ricerca e filtro per collezione.

Seconda richiesta: "fallo più carino, metti anche le foto o i video di presentazione se ci sono (non generarne di nuovi)",
poi "togli studio espresso".

Richiesta del committente (testuale):

> Puoi fare un unico sito, anche molto semplice, con tutti i siti che abbiamo fatto su Netlify?

Ambito concordato: i concept di caffè, immersive, food, calcio ecc. Esclusi i siti personali o di clienti con
dominio proprio, gli scraper, i test e i progetti con nome generato a caso.

- Dati: `data.js` (unico file da toccare per aggiungere o togliere un sito). Le voci di Food e Vol. 02
  riprendono nome, categoria e colore da `sites.json`; per le altre si usa solo il nome del progetto Netlify,
  senza descrizioni inventate.
- Anteprime: per i siti della repo `media/<slug>.jpg` e `media/<slug>.mp4` (copie di `sites/<slug>/media/thumb.jpg` e
  `preview.mp4`); per gli altri lo screenshot automatico di Netlify dell'ultimo deploy (URL in `data.js`, caricato dal browser).
  Se un'immagine non si carica resta un poster tipografico con le iniziali. Ripubblicando un sito esterno lo screenshot
  cambia URL: aggiornarlo in `data.js`.
- HTML/CSS/JS statici, niente `_shared/`, niente build. `noindex` perché è una pagina di servizio.
- Netlify: progetto `website3d-indice` (vedi `sites.json`, chiave `indice`).
