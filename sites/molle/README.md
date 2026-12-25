# Molle — gelatine alla frutta che si tirano

> Collezione **Vol. 03**: vedi `docs/COLLECTION-VOL3.md`. Valgono `docs/PROMPT-BASE.md` e `docs/BRIEF.md`, con le deroghe indicate sotto.

## Prompt del progetto

> https://recordmee.com/
> riesci a rifarli tutti? prendi le idee e le rifai a modo nostro

## Dati del progetto

- **Brand**: Molle (di fantasia). Dichiarato nel piede della pagina.
- **Settore** (`sector` in `sites.json`): food · categoria Food & Drink
- **Sito ufficiale**: nessuno.
- **Pubblico / obiettivo**: far venire voglia di toccare il prodotto: si può farlo davvero.
- **Materiali forniti**: nessuno. Da recordmee.com vengono solo le idee di interazione: niente immagini, testi, prompt o codice.
- **Riferimento di partenza**: "Jelly Garden" (categoria Food & Drink) su recordmee.com: la frutta di gelatina con fisica soffice, da toccare e spostare.
- **Esito**: bocciato dal committente; il confronto è in `docs/COLLECTION-VOL3.md`.
- **Informazioni verificate**: nessun dato reale; la pagina non contiene prezzi, indirizzi, premi o numeri.

## Concept

- **Meccaniche di partenza**: meccaniche "fisica gelatina", "blob di vetro/sapone", "prodotti in sfilata", "costruttore a strati".
- **Idea portante**: spicchi di gelatina su una tovaglia a quadri. Hanno fisica soffice vera e lasciano vedere la tovaglia attraverso, deformata; ogni frutto ha un modo suo di muoversi.
- **Prodotto eroe**: gli spicchi: forme SDF convertite in mesh, deformate da un reticolo 3×3×3.
- **Processo raccontato dallo scroll**: cade il nome → salta il limone → scivola l'anguria → rotola il kiwi → si siede il lampone → dondola l'arancia → pressa → scatola da riempire → finale.
- **Particelle**: zucchero: si deposita sulla superficie (pulsante "Zucchero" e lettere finali).
- **Morphing / trasformazione**: schiacciamento e recupero di forma guidati dallo scroll e dal trascinamento.
- **Palette e font**: un colore pieno per frutto, tovaglia a quadri dello stesso tono.
- **Call to action**: sì, giocosa: "Falle ricadere" (resta nella pagina).
- **File**: `shapes.js` (forme → mesh), `soft.js` (fisica soffice e collisioni), `jelly.js` (tovaglia, rifrazione, zucchero), `main.js`.

## Video

Nessuno. È una **deroga** a PROMPT-BASE: i clip Higgsfield consumano crediti e vanno approvati dal committente. Qui l'immagine è 3D in tempo reale.

## Storyboard

| # | Scena | Scroll | 3D | Tipografia | Transizione |
|---|---|---|---|---|---|
| 1 | Cade | pinned | le lettere del nome cadono e rimbalzano | HTML sopra il canvas | continua, senza stacchi |
| 2 | Limone | pinned | salta | HTML sopra il canvas | continua, senza stacchi |
| 3 | Anguria | pinned | scivola | HTML sopra il canvas | continua, senza stacchi |
| 4 | Kiwi | pinned | rotola | HTML sopra il canvas | continua, senza stacchi |
| 5 | Lampone | pinned | si siede, schiacciato dallo scroll | HTML sopra il canvas | continua, senza stacchi |
| 6 | Arancia | pinned | dondola | HTML sopra il canvas | continua, senza stacchi |
| 7 | Pressa | pinned | la torre viene compressa e torna su | HTML sopra il canvas | continua, senza stacchi |
| 8 | Scatola | pinned | cinque gusti, massimo 12, scuoti / zucchero / svuota | HTML sopra il canvas | continua, senza stacchi |
| 9 | Finale | pinned | lettere zuccherate | HTML sopra il canvas | continua, senza stacchi |

## Checklist (da `docs/PROMPT-BASE.md`)

- [ ] Video di background scroll-driven: non previsto (deroga sopra)
- [x] Scena Three.js narrativa con camera movement
- [x] Morphing, transizioni continue, sezioni pinned
- [x] Illuminazione dinamica e profondità
- [x] Interazione con puntatore e tocco
- [x] Fallback senza WebGL e `prefers-reduced-motion`
- [x] Zero errori in console e zero 404 (`scripts/test-sites.mjs --only=molle`)
- [x] Prove specifiche (`scripts/check-immersive.mjs --site=molle --actions=scripts/actions/molle.mjs`)
- [x] Screenshot desktop e mobile controllati
- [ ] 60 FPS su dispositivi reali: **da verificare**. L'ambiente di sviluppo ha solo una GPU software.

## Stato e note

- Stato: completo, non pubblicato su Netlify.
- Musica: assente (non richiesta).
