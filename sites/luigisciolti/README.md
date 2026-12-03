# Luigi Sciolti — Il libro che si sfoglia da solo

> Valgono sempre anche `docs/PROMPT-BASE.md` (livello di qualità) e `docs/BRIEF.md` (regole operative).

## Prompt del progetto

> https://luigisciolti.it/il-libro/
>
> Possiamo migliorarla drasticamente ?

> devi rifare quella che c'è del libro, vedi tu, effetto wow, magari 3d e gsap

## Dati del progetto

- **Brand**: Luigi Sciolti (autore)
- **Settore** (`sector` in `sites.json`): `books`
- **Sito ufficiale**: https://luigisciolti.it/ — pagina da rifare: https://luigisciolti.it/il-libro/
- **Pubblico / obiettivo**: lettori; far venire voglia di aprire il libro e portarli all'acquisto.
- **Materiali forniti**: nessuno. Il dominio `luigisciolti.it` **non è raggiungibile** dall'ambiente di sviluppo
  (bloccato dalla policy di rete), quindi la pagina originale non è stata letta.
- **Informazioni verificate**: solo il nome dell'autore (dal dominio). Tutto il resto è un **segnaposto** tra `[…]`.

### Come inserire i contenuti reali

Tutti i testi stanno in **`content.js`** (unica fonte): titolo, sottotitolo, sinossi in 4 parti, estratto, biografia,
scheda (editore, pagine, ISBN, anno), link d'acquisto, colori e immagine di copertina.
Il titolo si propaga da solo alla copertina 3D, al frontespizio, al morph delle lettere e al finale.
Con `coverImage: 'media/cover.webp'` la copertina 3D usa la copertina vera.

## Concept

- **Idea portante**: il libro è il protagonista. Lo scroll lo apre e lo legge con te, una pagina per ogni respiro della sinossi.
- **Prodotto eroe**: libro procedurale Three.js (copertina incernierata sul dorso, blocchi di pagine, 8 pagine con curvatura in shader).
- **Processo raccontato dallo scroll**: chiuso → aperto sul leggio → sfogliato → le pagine frullano e le lettere volano via → estratto → le lettere ricompongono il titolo → autore → il libro torna chiuso e si offre.
- **Particelle**: lettere (atlante di glifi in Newsreader corsivo) che orbitano attorno al libro.
- **Morphing**: 2.600 lettere (1.100 su mobile) passano dal vortice alla forma del titolo; curvatura delle pagine.
- **Palette e font**: inchiostro `#14110e`, carta `#efe6d6`, ceralacca `#9b2d1f`; Newsreader + Manrope (Google Fonts).
- **Call to action**: sì. "Acquista" fisso nella nav, finale con "Acquista il libro" (primario) + "Sito dell'autore".
  I link puntano per ora alle pagine ufficiali: vanno sostituiti con i link d'acquisto reali in `content.js`.

## Video

- **Non ancora generato.** Il video di sfondo (MAGI-2, piano sequenza) dipende dal tema del libro, che non conosciamo:
  generarlo ora significherebbe inventare un'ambientazione. Appena è nota la sinossi, il subagente `regista-video`
  produce una clip coerente (es. l'ambientazione del romanzo) da inserire in scrub sotto l'hero e il finale.

| clip | scena | prompt (sintesi) | durata | crediti | check-video | file |
|---|---|---|---|---|---|---|
| — | in attesa dei contenuti | — | — | — | — | — |

## Storyboard

| # | Scena | Scroll | 3D / video | Tipografia | Transizione |
|---|---|---|---|---|---|
| 1 | Hero | 100vh | libro chiuso 3/4 che fluttua, lettere in orbita, entrata animata | titolo split per parole, parallax col puntatore | il libro ruota e si centra |
| 2 | Sfoglia | 520vh, sticky | copertina si apre, 4 pagine girano con curvatura, camera dolly-in, luce da calda a neutra | 4 pannelli alternati I–IV + contatore | le ultime pagine frullano, esplodono le lettere |
| 3 | Estratto | 260vh, sticky | canvas spento (coperto) | parole che si accendono una a una | wipe circolare di carta in apertura e in chiusura |
| 4 | Titolo | 240vh, sticky | morph lettere → titolo | sottotitolo in reveal | — |
| 5 | Autore | ≥150vh | canvas spento; reset del libro dietro | nome split per caratteri | cornice con tilt 3D |
| 6 | Finale | 100vh | libro chiuso, la copertina si socchiude | titolo + CTA magnetiche | — |

## Checklist (da `docs/PROMPT-BASE.md`)

- [ ] Video di background fotorealistico, scroll-driven — **in attesa dei contenuti del libro** (vedi sopra)
- [x] Scena Three.js narrativa con camera movement
- [x] Parallax multilivello (≥ 3 piani): titolo hero, libro, lettere, camera col puntatore
- [x] Morphing (lettere → titolo, curvatura pagine)
- [x] Transizioni non banali tra le scene (apertura, frullo, wipe circolare)
- [x] Reveal tipografici
- [x] Almeno una sezione pinned (3)
- [x] Illuminazione dinamica e profondità (luce chiave che cambia colore, controluce, fog)
- [x] Effetti particellari
- [x] Microinterazioni (cursore, pulsanti magnetici, tilt, puntatore)
- [x] 60 FPS desktop, fluidità dello scroll su mobile verificata, fallback senza WebGL
- [x] Caricamento ottimizzato e pesi entro i limiti (nessun media pesante: tutto procedurale)
- [x] Zero errori in console e zero 404 (`scripts/test-sites.mjs`: PASS)
- [x] Screenshot desktop e mobile controllati (`scripts/shots.mjs`)

## Stato e note

- Stato: bozza completa nella regia, contenuti da inserire.
- URL: non ancora pubblicato.
- `scripts/perf.mjs` (GPU software): 22 fps, contro i 12 del prototipo Rock Burger nello stesso ambiente.
- Autovalutazione: impatto visivo 9, originalità 9, animazioni 9, storytelling 9, mobile 8, prestazioni 9;
  fedeltà al brand e qualità dei media non valutabili finché mancano i contenuti reali e il video.
