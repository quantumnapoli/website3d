# Riga — l'assistente che sta in un foglio a righe

> Collezione **Vol. 03**: vedi `docs/COLLECTION-VOL3.md`. Valgono `docs/PROMPT-BASE.md` e `docs/BRIEF.md`, con le deroghe indicate sotto.

## Prompt del progetto

> https://recordmee.com/
> riesci a rifarli tutti? prendi le idee e le rifai a modo nostro

## Dati del progetto

- **Brand**: Riga (di fantasia). Dichiarato nel piede della pagina.
- **Settore** (`sector` in `sites.json`): tech · categoria AI Product
- **Sito ufficiale**: nessuno.
- **Pubblico / obiettivo**: chi apre il sito capisce che cosa fa un assistente AI senza vedere un'interfaccia: guarda le righe e ci scrive sopra.
- **Materiali forniti**: nessuno. Da recordmee.com vengono solo le idee di interazione: niente immagini, testi, prompt o codice.
- **Riferimento di partenza**: "Nomi Ai Agent" (categoria AI Product) su recordmee.com: il cucciolo reso a righe orizzontali, il titolo a pixel, il fumetto.
- **Esito**: bocciato dal committente; il confronto è in `docs/COLLECTION-VOL3.md`.
- **Informazioni verificate**: nessun dato reale; la pagina non contiene prezzi, indirizzi, premi o numeri.

## Concept

- **Meccaniche di partenza**: meccaniche "resa a righe/ASCII", "creatura che segue il cursore", "forme che diventano altro", "parola gigante".
- **Idea portante**: tutto il sito è un foglio di quaderno. Le righe blu si incurvano e formano un bassotto, una busta, una sveglia con l'ora vera, una tazza, sette etichette dei giorni; il rumore le spettina e l'assistente le rimette in riga.
- **Prodotto eroe**: il bassotto di righe (SDF in raymarching, reso come rilievo delle righe).
- **Processo raccontato dallo scroll**: copertina → sveglia → settimana sulla schiena del cane → rumore → forme → scrivi tu → notte.
- **Particelle**: nessun sistema separato: sono le righe a disperdersi e ricomporsi.
- **Morphing / trasformazione**: bassotto → sveglia → busta → tazza → testo scritto dal visitatore, per fusione di campi di distanza.
- **Palette e font**: carta `#fdfcf7`, righe blu, margine rosso; di notte il foglio si inverte.
- **Call to action**: sì, nel finale: riporta a scrivere sul foglio (nessuna destinazione esterna).
- **File**: `shaders.js` (raymarching in un buffer, poi disegno delle righe con occlusione corretta), `main.js` (scene, testo, puntatore).

## Video

Nessuno. È una **deroga** a PROMPT-BASE: i clip Higgsfield consumano crediti e vanno approvati dal committente. Qui l'immagine è 3D in tempo reale.

## Storyboard

| # | Scena | Scroll | 3D | Tipografia | Transizione |
|---|---|---|---|---|---|
| 1 | Copertina | pinned | bassotto che segue il puntatore | HTML sopra il canvas | continua, senza stacchi |
| 2 | Sveglia | pinned | quadrante con l'ora reale | HTML sopra il canvas | continua, senza stacchi |
| 3 | Settimana | pinned | sette giorni sulla schiena, il cane si allunga | HTML sopra il canvas | continua, senza stacchi |
| 4 | Rumore | pinned | le righe si spettinano e tornano dritte | HTML sopra il canvas | continua, senza stacchi |
| 5 | Forme | pinned | busta e tazza | HTML sopra il canvas | continua, senza stacchi |
| 6 | Scrivi | pinned | campo di testo: le parole diventano rilievo delle righe | HTML sopra il canvas | continua, senza stacchi |
| 7 | Notte | pinned | inversione carta/inchiostro | HTML sopra il canvas | continua, senza stacchi |

## Checklist (da `docs/PROMPT-BASE.md`)

- [ ] Video di background scroll-driven: non previsto (deroga sopra)
- [x] Scena Three.js narrativa con camera movement
- [x] Morphing, transizioni continue, sezioni pinned
- [x] Illuminazione dinamica e profondità
- [x] Interazione con puntatore e tocco
- [x] Fallback senza WebGL e `prefers-reduced-motion`
- [x] Zero errori in console e zero 404 (`scripts/test-sites.mjs --only=riga`)
- [x] Prove specifiche (`scripts/check-immersive.mjs --site=riga --actions=scripts/actions/riga.mjs`)
- [x] Screenshot desktop e mobile controllati
- [ ] 60 FPS su dispositivi reali: **da verificare**. L'ambiente di sviluppo ha solo una GPU software.

## Stato e note

- Stato: completo, non pubblicato su Netlify.
- Musica: assente (non richiesta).
