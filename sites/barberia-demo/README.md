# Barberia — Il Taglio (hero 3D demo)

## Prompt del progetto

> https://giovanniaiellobarberia.com
>
> Allora, dobbiamo rifare questo. Mi serve solo una demo per una Hero fatta bene, con magari il 3D delle forbici, con qualcosa di effettivamente wow. Cioè, una testa che esce, un taglio che viene fatto.
>
> Possiamo utilizzare eventualmente anche Higgsfield con EP1, 12 secondi. E fare uno scroll, oppure utilizzare solo ed esclusivamente effetti 3D wow. Fammi solo la parte di scroll iniziale della Hero.

Precisazione del committente, durante il lavoro: "la demo deve essere generica".

## Dati del progetto

- **Brand**: nessuno. È una demo generica per barberie: "Barberia" è un wordmark segnaposto.
- **Settore** (`sector`): `barber`
- **Sito di riferimento**: giovanniaiellobarberia.com. Il container non lo raggiunge (host non consentito dalla rete),
  quindi la demo non usa dati, logo o foto del sito. Coerente con la richiesta di una demo generica.
- **Ambito**: solo la hero (scroll iniziale), non un sito completo.
- **Informazioni verificate**: nessuna. Testi evocativi senza fatti (niente indirizzi, prezzi, servizi reali).

## Concept

- **Idea portante**: "Si arriva così. Si esce così." Lo scroll è la seduta dal barbiere.
- **Prodotto eroe**: le forbici (3D procedurale: lame estruse in acciaio, gambi, anelli brunito, vite in ottone)
  e una testa da manichino in porcellana con capelli veri in shader.
- **Processo raccontato dallo scroll**: la testa emerge dal buio → i capelli crescono → le forbici girano intorno alla testa
  (tempia → nuca → tempia) tagliando una sfumatura bassa, poi passano sulla cima → la testa si gira di 3/4, wordmark e CTA.
- **Particelle**: le ciocche tagliate (fino a 24.000 ciocche) cadono legate allo scroll: se ti fermi restano sospese
  a mezz'aria (bullet time), se torni su risalgono e si riattaccano. Polvere nel fascio di luce.
- **Morphing**: crescita dei capelli (rasato → lunghi) e cambio di forma del taglio (lunghi → sfumatura con ciuffo).
- **Palette e font**: nero caldo `#0c0a09`, osso `#efe7dc`, ottone `#c9a36a`. Bodoni Moda (display) + Archivo (etichette).
- **Call to action**: sì, segnaposto: "Prenota" nella nav e "Prenota il tuo posto" nel finale (link interni `#prenota`).

## Video

**Deroga dichiarata**: nessun video. Il committente ha lasciato la scelta tra video Higgsfield e "solo effetti 3D wow";
si è scelto il 3D procedurale puro (controllo totale del taglio, scrub reversibile, nessun credito speso).
Un video Higgsfield si può aggiungere in seguito come sfondo della fase finale.

## Storyboard (hero pinnata con `position: sticky`, 640vh, timeline GSAP scrubbata)

| p (0..1) | Scena | 3D | Tipografia |
|---|---|---|---|
| 0 – 0.06 | Apertura | le forbici arrivano dal fondo ruotando e fanno il primo colpo (clic/tap = colpo) | "L'arte del taglio" sale riga per riga |
| 0.06 – 0.34 | Arrivo | la testa emerge dal basso, i capelli crescono, la luce passa da fredda a calda | "Si arriva così." |
| 0.38 – 0.70 | Lama | orbita della camera dietro la testa insieme alle forbici, sfumatura e pioggia di ciocche | "Una lama. Un gesto preciso." |
| 0.70 – 0.80 | Sfumatura | passaggio sulla cima da dietro in avanti | "Sfumatura a mano, millimetro per millimetro." |
| 0.80 – 1 | Uscita | testa di 3/4, luce oro, forbici chiuse a riposo | "Si esce così." + wipe del wordmark + CTA |

## Checklist

- [ ] Video Higgsfield (deroga, vedi sopra)
- [x] Scena Three.js narrativa con camera movement (crane, dolly, orbita di ~220°)
- [x] Parallax multilivello (parola gigante di fondo, bagliore, scena 3D, polvere, testi)
- [x] Morphing (crescita e taglio dei capelli)
- [x] Transizioni non banali (wipe del wordmark con clip-path, cambio di temperatura della luce)
- [x] Reveal tipografici
- [x] Sezione pinnata con timeline in scrub
- [x] Illuminazione dinamica (rig agganciato alla camera, fascio volumetrico, temperatura che cambia)
- [x] Effetti particellari (ciocche tagliate, polvere)
- [x] Microinterazioni (cursore, puntatore che muove camera e forbici, clic = colpo di forbice, pulsanti magnetici)
- [x] Fallback senza WebGL (testi leggibili), mobile con 9.000 ciocche invece di 24.000
- [x] Zero errori in console e zero 404 (`scripts/test-sites.mjs --only=barberia-demo`: PASS)
- [x] Screenshot desktop e mobile controllati

## Stato e note

- Stato: pubblicata.
- URL: https://barberia-3d-demo.netlify.app
- Le misure di fluidità fatte qui girano su GPU software: va provata su un laptop e un telefono reali.
