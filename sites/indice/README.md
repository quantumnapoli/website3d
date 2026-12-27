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

## Aggiornamento 17/12/2026

Richiesta del committente: "si aggiungi anche altro che ci siamo persi, tipo race e vedi tu".

- Aggiunti i concept pubblicati dopo il 3/12 (e tre rimasti fuori prima: Guscio Testudo, Guscio Carpisa, Cyborg Mirror).
- Nuove sezioni: **Two Buttons** (versioni del sito dello studio (Final, New e Wow poi eliminate anche da Netlify su richiesta), Loft, Race, Test drive, Duo, Volume), **Musica e club**
  (Anyma, David Guetta, Deborah De Luca, Giuseppe Ottaviani, Indira Paganotto, DC-10, Cavo Paradiso, Papaya; Joseph Capriati
  spostato qui da "Altri"), **Mondi 3D in tempo reale** (VISCERA, STRATUM, FREQUENZA, TEMPESTA, KINETICA).
- Oca Nera Burger Station in Food; in "Altri" Rossore, Jaked, Cammarota Sartoria, MAYpad32, Guscio, Barberia, Onda, Cinevoro,
  Spline Lab, Cyborg Mirror. Tra le pagine raccolta: Tipologie di sito e Libreria effetti.
- "Vertex · The Future Is Built" ora si chiama **APEX · The Future Is Built** (rinominato per non duplicare VERTEX).
- Restano esclusi, come da regole: siti personali o di clienti con dominio proprio (es. emanueleesposito.com, ileven.it),
  scraper, test con nome generato a caso, Studio Espresso, Space Pillow (anteprima per un cliente).
- Anteprime: screenshot Netlify dell'ultimo deploy di ciascun sito.
