# FOLD — From flat to extraordinary

> Collezione **Immersive Collection Vol. 02** (`docs/COLLECTION-VOL2.md`). Valgono anche `docs/PROMPT-BASE.md` e `docs/BRIEF.md`,
> salvo dove il prompt del committente li sostituisce (nessun video, nessuna foto, brand di fantasia: vedi la tabella nel documento della collezione).

## Prompt del progetto

Prompt master generale: `docs/COLLECTION-VOL2.md` (testuale). Sezione di questo sito, testuale:

> 3. FOLD
>
> Categoria: packaging, cartotecnica e imballaggi
>
> Concept: FROM FLAT TO EXTRAORDINARY.
>
> Direzione artistica
>
> Origami contemporaneo, design editoriale svizzero, geometrie precise, carta premium e composizioni tipografiche sperimentali.
>
> Palette:
>
> - Bianco carta.
> - Nero inchiostro.
> - Arancione fluorescente.
> - Blu elettrico.
> - Kraft naturale.
>
> Meccanica principale
>
> La piegatura.
>
> Ogni elemento tridimensionale nasce da superfici bidimensionali che si piegano attraverso movimenti geometricamente coerenti.
>
> Non utilizzare morphing arbitrario.
>
> Costruisci pannelli collegati attraverso cerniere virtuali e punti di rotazione corretti.
>
> Sequenza immersiva
>
> 0–3 secondi — THE SHEET
>
> Un grande foglio di cartone occupa uno spazio tridimensionale minimale.
>
> Linee tecniche, tratteggi e punti di piegatura appaiono sulla superficie.
>
> La camera osserva il foglio dall'alto.
>
> Headline:
>
> IT ALL STARTS WITH A SHEET.
>
> 3–6 secondi — THE FIRST FOLD
>
> Le superfici iniziano a piegarsi ordinatamente.
>
> I pannelli ruotano attorno alle rispettive cerniere.
>
> La camera passa gradualmente dalla vista superiore a una prospettiva tridimensionale.
>
> Nasce una prima scatola.
>
> 6–9 secondi — THE BOX
>
> La scatola si completa.
>
> La grafica del packaging appare sulle superfici attraverso texture procedurali.
>
> Il cartone deve avere spessore, bordi e materiali credibili.
>
> 9–12 secondi — THE UNBOXING
>
> La scatola si apre.
>
> All'interno compare un prodotto geometrico premium, creato appositamente per la demo.
>
> La camera entra nell'imballaggio e mostra la struttura interna.
>
> Testo:
>
> DESIGNED TO REVEAL.
>
> 12–15 secondi — BEYOND THE BOX
>
> La camera attraversa una serie di packaging differenti:
>
> - Scatola magnetica.
> - Packaging esagonale.
> - Confezione a cassetto.
> - Scatola cilindrica.
>
> Ogni struttura si apre mostrando il proprio meccanismo.
>
> 15–18 secondi — PAPER ARCHITECTURE
>
> Le scatole diventano elementi modulari di una grande installazione architettonica.
>
> La camera attraversa corridoi costruiti con cartone e superfici piegate.
>
> 18–21 secondi — MATERIAL EXPERIENCE
>
> Mostra macro dettagli di differenti materiali:
>
> - Carta naturale.
> - Cartone kraft.
> - Superficie goffrata.
> - Carta metallizzata.
> - Finitura soft-touch simulata.
>
> Utilizza shader procedurali e illuminazione radente.
>
> 21–24 secondi — CUSTOM DESIGN
>
> Una confezione ruota lentamente.
>
> L'utente può modificare colori, pattern e grafica attraverso controlli minimali.
>
> La struttura tridimensionale rimane invariata.
>
> 24–27 secondi — THE COLLECTION
>
> Una successione di packaging si apre e si chiude con movimenti sincronizzati.
>
> Crea una coreografia geometrica elegante, precisa e reversibile.
>
> 27–30 secondi — FINAL COMPOSITION
>
> Tutte le confezioni formano una grande composizione scultorea.
>
> La camera arretra.
>
> Headline:
>
> FOLD. THINK OUTSIDE THE BOX.
>
> Interazioni specifiche
>
> - Apertura e chiusura dei packaging.
> - Controllo delle piegature.
> - Configurazione cromatica.
> - Cambio dei pattern.
> - Rotazione dei modelli.
> - Esplorazione delle strutture interne.
>
> Effetto WOW
>
> Trasformare un semplice foglio di carta in un intero universo tridimensionale attraverso piegature realistiche e coreografie geometriche.

## Dati del progetto

- **Brand**: FOLD (di fantasia), packaging e cartotecnica.
- **Settore** (`sector` in `sites.json`): `packaging`.
- **Sito ufficiale**: nessuno (brand dimostrativo). Nessun link esterno, nessun dato commerciale.
- **Materiali forniti**: solo il prompt. Logo, grafiche e texture sono disegnati in codice (SVG e canvas).
- **Informazioni verificate**: nessuna informazione commerciale. I testi in inglese sono quelli del prompt; le frasi italiane descrivono
  ciò che si vede, senza affermare fatti (niente prezzi, clienti, numeri, premi).

## Versione 2 (04/12/2026): stile flat

Il committente ha bocciato la v1 (mondo 3D "finto" con tavolo, corridoi e muri di scatole) e ha indicato come riferimento
**wildhop-3d-concept.netlify.app**: campi di colore pieni, una parola gigante dietro un prodotto 3D pulito, tagli diagonali
tra un colore e l'altro, schieramento finale. La v2 riprende la meccanica del prompt (la piega, il foglio, la palette) dentro quel linguaggio,
con il motore condiviso `shared/engine/showcase/` (lo stesso di KINETIC). Il prompt sopra resta il riferimento per contenuti e tono.

### Direzione artistica
- **Palette**: carta `#f2efe8`, inchiostro `#121212`, arancione fluo `#ff5b14`, blu elettrico `#2340ff`, kraft `#c49a66`.
  Ogni confezione ha il suo campo: 01 MAILER arancione, 02 TUBO blu, 03 SCATOLA kraft, 04 SHOPPER nero (borsa bianca, parola in bianco carta).
- **Tipografia**: Archivo variabile, larghezza 62 e peso 900 per titoli e parole giganti; Archivo normale per il testo.
- **Logo**: il foglio quadrato con l'angolo piegato (lembo fluo) + FOLD, in SVG nella nav e su canvas nelle stampe.
- **Segni tecnici**: crocini di registro, tratteggi di piega, "PIEGA QUI ↓" stampati sulle confezioni; griglia blu al 7% sul fondo dell'apertura.
- Headline del prompt mantenute in inglese: "It all starts with a sheet.", "Think outside the box.", "From flat to extraordinary", "Fold. Think outside the box.".

### Sequenza
1. **Capitoli bloccati** (`#confezioni`): le quattro confezioni viste dall'alto sul foglio a griglia con banda blu diagonale; la camera scende
   di fronte mentre il cerchio arancione si apre dal mailer. Un campo di colore per confezione, parola gigante dietro, "01 / 04", nome, note.
   Tagli diagonali tra i colori; alla fine le colonne salgono e le confezioni si mettono in fila.
2. Banda nera "Think outside the box." con bottone.
3. Lo studio: frase che si accende parola per parola, tre colonne, numeri (solo conteggi della pagina, nessun dato commerciale).
4. Le quattro forme: fisarmonica con istantanee 3D e schede (materiale, chiusura, stampa, uso).
5. Strisce in marquee: "From flat to extraordinary", "Taglia · Cordona · Piega · Stampa".
6. Giradischi trascinabile; con lo shopper davanti il fondo diventa nero e la nav si inverte.
7. Il processo: Fustella, Campione, Grafica, Piega (barre con taglio diagonale).
8. Modulo dimostrativo su fondo arancione; footer nero con FOLD gigante.

### Tecnica
- `products.js`: mailer (box con stampe per faccia e labbro del coperchio), tubo (cilindro con spirale, coperchio e fondo), scatola kraft
  (fondo + coperchio a calzare con nastro e sigillo), shopper (corpo, bordo ripiegato, manici ritorti, interno scuro). Tutto disegnato su canvas.
- La v1 (`js/packaging.js`, `js/prints.js`, fustella con cerniere) è stata rimossa: resta nella cronologia git.
- Senza WebGL: schermate impilate di colori e parole. Reduced-motion: niente smoothing né animazioni d'ingresso.

## Stato

- URL: https://fold-3d-concept.netlify.app (Netlify `fold-3d-concept`).
- Verificato con `scripts/test-sites.mjs --only=fold` (PASS) e screenshot desktop 1440×900 e mobile 390×844 di ogni sezione.
