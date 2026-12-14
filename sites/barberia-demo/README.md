# Barberia — Il Taglio (hero 3D demo)

## Prompt del progetto

> https://giovanniaiellobarberia.com
>
> Allora, dobbiamo rifare questo. Mi serve solo una demo per una Hero fatta bene, con magari il 3D delle forbici, con qualcosa di effettivamente wow. Cioè, una testa che esce, un taglio che viene fatto.
>
> Possiamo utilizzare eventualmente anche Higgsfield con EP1, 12 secondi. E fare uno scroll, oppure utilizzare solo ed esclusivamente effetti 3D wow. Fammi solo la parte di scroll iniziale della Hero.

Precisazioni del committente, durante il lavoro:
- "la demo deve essere generica".
- Prima versione (testa procedurale Three.js) bocciata: "il 3D così non va bene", "più semplice ma effetto wow", "vedi l'ultimo video fatto da happywan".
- "sempre a 480p": video Higgsfield di base con Happy Wan a 480p; per risoluzioni maggiori serve la conferma del committente.

## Dati del progetto

- **Brand**: nessuno. Demo generica per barberie: "Barberia" è un wordmark segnaposto.
- **Settore** (`sector`): `barber`
- **Ambito**: solo la hero (scroll iniziale).
- **Informazioni verificate**: nessuna. Testi evocativi senza fatti.

## Concept (v2)

- **Idea portante**: il video è la storia, la tipografia reagisce ai suoi momenti. Lo scroll muove il tempo del film (timecode in basso).
- **Apertura**: lo schermo si apre come un taglio (due barre nere che si separano da una fessura) e compare "Barberia" sopra il rasoio.
- **Il taglio**: quando la lama attraversa il quadro (~1,6 s del video) una linea di luce taglia il titolo lungo la diagonale
  e le due metà scivolano via in direzioni opposte, mentre esplodono i capelli.
- **I capelli**: "Ogni capello al suo posto." arriva a lettere sparse che si ricompongono insieme ai capelli che diventano un taglio.
- **Il gesto**: "Un gesto. Una firma." con reveal a maschera mentre il barbiere rifinisce.
- **Finale**: il nome atterra nello spazio vuoto del marmo accanto al rasoio, con "Taglio · Barba · Rituale" e CTA.
- **Palette e font**: nero `#070707`, osso `#f1ebe2`, ottone `#c9a36a`. Bodoni Moda + Archivo.
- **Call to action**: sì, segnaposto ("Prenota" nella nav, "Prenota il tuo posto" nel finale, link interni).

## Video

| clip | scena | modello | risoluzione | durata | check-video | file |
|---|---|---|---|---|---|---|
| hero | rasoio con occhio riflesso → capelli in volo → taglio sul cliente → salone → scena riflessa sul rasoio sul marmo | `happy_wan` (generato dal committente su Higgsfield, job `69b737a1`) | 480p | 10 s | nessun taglio, un salto a 5,0 s (capelli → salone), accettato dal committente come riferimento | `media/hero.mp4` (all-intra per lo scrub, 2 MB) |

- Grana pellicola e vignettatura in CSS nascondono la bassa risoluzione.
- `media/hero-m.mp4`: versione per telefono (640 px, all-intra, 644 KB) per caricare in un terzo del tempo.

## Caricamento (fix mobile)

Su mobile, soprattutto iPhone, il browser non scarica il video in anticipo: ogni seek dello scrub andava in rete e il video
scattava o restava fermo. Ora il video si scarica tutto in memoria con `fetch` (percentuale reale a schermo), diventa un
blob locale, viene sbloccato con un play/pausa muto e solo dopo si libera lo scroll (bloccato durante il caricamento).
La linea del caricamento diventa la fessura da cui si apre lo schermo. Verificato con rete simulata a 1,5 Mbit/s su
profilo iPhone 13: caricamento in ~12 s e scrub funzionante.
- Un render a 1080p (job `6bcd1164`, 48 crediti) era partito prima della regola "sempre 480p" e non si poteva annullare: non è usato.

## Deroghe rispetto a `docs/PROMPT-BASE.md`

- Niente scena Three.js: bocciata dal committente in favore di "più semplice ma effetto wow". Il motore condiviso resta per GSAP/Lenis.
- Il video ha un salto a 5,0 s invece del piano sequenza puro: è il video scelto dal committente.

## Verifiche

- `scripts/test-sites.mjs --only=barberia-demo`: FAIL atteso solo per assenza di canvas WebGL (deroga); zero errori JS, zero 404, video pronto, ScrollTrigger attivo su desktop e mobile.
- Screenshot desktop e mobile controllati a ogni fase (titolo, taglio, capelli, gesto, finale).
- Server locale di prova: serve il supporto alle richieste Range per lo scrub (Netlify lo ha; `python -m http.server` no).

## Stato e note

- Stato: pubblicata.
- URL: https://barberia-3d-demo.netlify.app
