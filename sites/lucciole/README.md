# Lucciole — un albergo che si sceglie al buio

> Collezione **Vol. 03**: vedi `docs/COLLECTION-VOL3.md`. Valgono `docs/PROMPT-BASE.md` e `docs/BRIEF.md`, con le deroghe indicate sotto.

## Prompt del progetto

> https://recordmee.com/
> riesci a rifarli tutti? prendi le idee e le rifai a modo nostro

## Dati del progetto

- **Brand**: Lucciole (di fantasia). Dichiarato nel piede della pagina.
- **Settore** (`sector` in `sites.json`): hotel · categoria Hotel & Travel
- **Sito ufficiale**: nessuno.
- **Pubblico / obiettivo**: scegliere la stanza dalla luce della finestra, non da una griglia di foto.
- **Materiali forniti**: nessuno. Da recordmee.com vengono solo le idee di interazione: niente immagini, testi, prompt o codice.
- **Riferimento di partenza**: "Capsule Hotel" (categoria Hotel & Travel) su recordmee.com: lo spaccato dell'edificio in cui si sceglie la stanza, ci si entra e si cambia la luce.
- **Esito**: bocciato dal committente; il confronto è in `docs/COLLECTION-VOL3.md`.
- **Informazioni verificate**: nessun dato reale; la pagina non contiene prezzi, indirizzi, premi o numeri.

## Concept

- **Meccaniche di partenza**: meccaniche "l'edificio come interfaccia di prenotazione", "particelle che compongono parole", "attraversare una soglia cambia l'ora".
- **Idea portante**: notte su uno scoglio. Uno sciame di lucciole scrive il nome, poi entra nelle finestre e ne accende nove, ognuna di un colore. La facciata si apre come una casa di bambola, si entra nella stanza scelta e si aspetta l'alba.
- **Prodotto eroe**: la casa: nove stanze arredate, tutta geometria procedurale in tre mesh.
- **Processo raccontato dallo scroll**: notte → si accendono le finestre → si toglie il muro → in camera (Leggo / Parlo / Dormo) → alba dal balcone → mattina.
- **Particelle**: le lucciole (2300 su desktop, 1100 su mobile): posizione calcolata dallo stato, quindi reversibile con lo scroll.
- **Morphing / trasformazione**: nome in cielo → sciame → luce delle stanze; notte viola → alba corallo → mattina turchese.
- **Palette e font**: viola/prugna di notte, nove tinte di luce, calce e turchese al mattino. Rosarivo e Albert Sans.
- **Call to action**: sì: "Entra nella stanza" e, nel finale, "Scegli un'altra luce" (restano nella pagina; nessuna prenotazione).
- **File**: `casa.js` (edificio, arredo, scoglio), `luce.js` (luce delle stanze nello shader, mare, cielo, lucciole), `main.js` (ripresa, scelta, ore del giorno).

## Video

Nessuno. È una **deroga** a PROMPT-BASE: i clip Higgsfield consumano crediti e vanno approvati dal committente. Qui l'immagine è 3D in tempo reale.

## Storyboard

| # | Scena | Scroll | 3D | Tipografia | Transizione |
|---|---|---|---|---|---|
| 1 | Notte | pinned | il nome scritto dalle lucciole | HTML sopra il canvas | continua, senza stacchi |
| 2 | Accendi una stanza | pinned | clic sulla finestra o pulsantiera a forma di facciata | HTML sopra il canvas | continua, senza stacchi |
| 3 | Senza muro | pinned | facciata a cerniera, nove interni | HTML sopra il canvas | continua, senza stacchi |
| 4 | In camera | pinned | giro di 180° verso la finestra, tre luci | HTML sopra il canvas | continua, senza stacchi |
| 5 | Alba | pinned | le lucciole escono, il sole sale | HTML sopra il canvas | continua, senza stacchi |
| 6 | Mattina | pinned | uscita dal balcone, casa di giorno | HTML sopra il canvas | continua, senza stacchi |

## Checklist (da `docs/PROMPT-BASE.md`)

- [ ] Video di background scroll-driven: non previsto (deroga sopra)
- [x] Scena Three.js narrativa con camera movement
- [x] Morphing, transizioni continue, sezioni pinned
- [x] Illuminazione dinamica e profondità
- [x] Interazione con puntatore e tocco
- [x] Fallback senza WebGL e `prefers-reduced-motion`
- [x] Zero errori in console e zero 404 (`scripts/test-sites.mjs --only=lucciole`)
- [x] Prove specifiche (`scripts/check-immersive.mjs --site=lucciole --actions=scripts/actions/lucciole.mjs`)
- [x] Screenshot desktop e mobile controllati
- [ ] 60 FPS su dispositivi reali: **da verificare**. L'ambiente di sviluppo ha solo una GPU software.

## Stato e note

- Stato: completo, non pubblicato su Netlify.
- Musica: assente (non richiesta).
