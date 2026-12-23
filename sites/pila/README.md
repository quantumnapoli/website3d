# PILA · Studio di siti web in 3D

Sito n. 2 della **Flat Depth Collection Vol. 03**, rifatto da zero il 23/12/2026 (seconda versione). Valgono `docs/PROMPT-BASE.md`,
`docs/BRIEF.md` (in particolare §13, regola dei tre secondi) e `docs/COLLECTION-VOL3.md` dove non derogati.

## Prompt del progetto (prima versione)

Testuale, da `docs/COLLECTION-VOL3.md` (committente, 19/12/2026):

> Per ognuno di questi devi ripropormi un'alternativa con lo stesso stile, ma con effetti che simulino il 3D. Se serve, crea delle immagini che poi puoi girare. Non so se generare video, ma non credo.
>
> Deve essere tutto molto flat, con effetti che sembrano uscire dallo schermo. Questi sono i riferimenti. Creami una decina di nuovi siti.

## Prompt della seconda versione

Testuale (committente, 23/12/2026):

> tuffo , pila e manteca dobbiamo modificarli
>
> Pila fa cagare: fare le schede è molto più figo. Se vogliamo dare l'idea di trovare dei siti che sono wow e dove si capisce quello che fanno, dobbiamo farlo un attimo meglio.
>
> Devi entrare nell'ottica che vendiamo siti wow che sono riconoscibili subito. Non possiamo scrivere frasi a cazzo.
>
> Però c'è sempre una hero fatta bene, dove gli elementi magari fluttuano e c'è una frase che ti fa capire di che stiamo parlando.

La prima versione mostrava finti siti disegnati in CSS, un tratto tutto nero e prezzi inventati: è stata eliminata per intero.

## Dati del progetto

- **Brand**: Pila, descrittore «Studio di siti web» (di fantasia). `sector`: `design`
- **Pubblico**: ristoranti, hotel, negozi e marchi che devono scegliere chi fa il loro sito
- **Sito ufficiale**: nessuno. Nessun link esterno, né ai siti mostrati né al portfolio (regola della repo)
- **Dichiarazioni**: studio e clienti di fantasia; le schermate invece sono di siti veri e funzionanti della repo. Nessun prezzo,
  tempo di consegna, premio, recensione o contatto

## Concept

- **Idea portante**: le schede SONO siti veri. Le facce delle schede sono schermate catturate dai siti cinematici della repo (solo
  marchi di fantasia) e sei sono vive: quando arrivano a fuoco parte un filmato breve del sito che scorre.
- **Oggetto protagonista**: la scheda, una lastra in Three.js con spessore, bordo tondo, luce da studio riflessa, retro con nome del
  cliente, ombra e sfocatura per distanza. Dodici schede e i relativi telefoni.
- **Una sola scena**: la camera non taglia mai. Ogni sezione è una figura delle stesse dodici schede (nuvola, volo, muro curvo,
  spirale, mazzo, corona) e lo scroll fonde una figura nella successiva, scheda per scheda.
- **Colore**: fondale mango `#FFC21A` che vira ad arancio, corallo e ritorno, inchiostro melanzana `#2A0714`, carta `#FFF6E6`. Il fondale
  è pieno e caldo perché le schede (verdi, blu, nere, crema) ci si stacchino tutte.
- **Font**: Funnel Display 800 per i titoli, Funnel Sans per i testi (Google Fonts).
- **Call to action**: «Che sito ti serve?» nel menu e nel finale. Dimostrativa: nessun dato raccolto o inviato, e lo si scrive.

### I dodici siti nelle schede

| Settore | Siti |
|---|---|
| Cibo e bevande | Frantuma (viva), Nuvola (viva), Brina |
| Casa e interni | Tondo, Modular, Chroma |
| Moto e bici | Valico (viva), Rombo (viva) |
| Orologi e tecnologia | Calibro (viva), Lume (viva), Eco |
| Sport e tempo libero | Valico, Playform |

Non ci sono ristoranti o hotel di fantasia fra i siti disponibili: il filtro usa i settori veri delle schede, mentre il finale parla
all'attività di chi visita («Ristorante o locale», «Hotel o casa vacanze»…) e dice da quale sito si partirebbe e perché.

## Storyboard

| # | Scena (`id`) | Scroll | 3D | Interazione |
|---|---|---|---|---|
| 1 | `hero` | ingresso di circa 2 s | il mazzo viene lanciato in aria e si apre in una nuvola di schede e telefoni su più distanze, con sfocatura | la nuvola segue il puntatore; clic su una scheda per aprirla |
| 2 | `volo` | 640vh, testo fermo | le schede vengono incontro alla camera; sei si fermano una alla volta in primo piano (viva), poi sfilano di lato | nome, settore, una riga su cosa fa il sito, «Apri la scheda»; frecce |
| 3 | `lavori` | 230vh, testo fermo | muro curvo attorno a chi guarda | trascinamento con lancio e inerzia, frecce, clic; il filtro per settore riordina le schede in 3D e manda le altre sul fondo |
| 4 | `servizi` | 420vh, testo fermo | spirale di schede che gira; davanti la scheda che fa da esempio al servizio; nella quarta voce esce il telefono | lo scroll cambia voce |
| 5 | `metodo` | 470vh, testo fermo | il mazzo si impila; la scheda davanti passa da appunti a bozza a matita, a struttura, a sito finito e vivo | lo scroll trascina la passata che trasforma la pagina |
| 6 | `contatti` | finale | corona di schede in orbita | si sceglie la propria attività e la scheda adatta vola in primo piano |
| + | scheda aperta | | la scheda si gira e viene avanti, il telefono esce da dietro, il fondale prende il colore del sito | tre fatti su quel sito, precedente e successiva, Esc |

## Media

- `media/siti/<slug>.webp`: schermate 1440x900; `<slug>-tel.webp`: versione telefono 585x1266. Catturate con Playwright dai siti della
  repo, senza ritocchi (nascosto solo il pulsante audio).
- `media/loop/<slug>.mp4`: sei filmati muti, 960x600, avanti e indietro, registrati fotogramma per fotogramma mentre il sito scorre
  (Valico: mentre la bici viene trascinata).
- `media/passi/`: appunti, bozza a matita e struttura ricavati dalla stessa schermata di Valico, quindi combaciano al pixel con il
  sito finito. Prodotti in codice (rilevamento dei contorni), nessuna immagine generata.
- `media/thumb.jpg`: ritaglio 900x1125 della hero.
- Nessun video o immagine generati, nessun audio: deroga Vol. 03 e scelta di questo progetto (il «video» sono i siti).

## File

`index.html`, `style.css`, `main.js` (pagina, muro, filtri, scheda aperta), `scene3d.js` (figure e passaggi), `cards.js` (geometria e
shader della scheda), `projects.js` (testi e colori dei siti).

## Checklist

- [x] Tre secondi: nome, descrittore, cosa fa e per chi, prodotto grande (siti veri), elementi che fluttuano
- [x] Una scena WebGL continua, nessuna sezione vuota o nera
- [x] Profondità di campo simulata (mipmap e bordi sfumati nello shader, nessun passaggio di post-produzione)
- [x] Particelle a tema: ritagli di cartoncino che partono con il mazzo
- [x] Mouse, tocco (`touch-action: pan-y`, lo scroll non si blocca) e tastiera (frecce, Esc, focus contenuto nella scheda aperta)
- [x] DPR max 1,5 (1,25 su telefono), densità ridotta da sola se il computer fatica, filmati in pausa fuori fuoco, render fermo a scheda del browser nascosta
- [x] `prefers-reduced-motion` e assenza di WebGL (`?nowebgl`): pagina ferma con griglia delle schermate, stessa scheda aperta in HTML
- [x] `noindex`, `concept-note`, nessun link esterno, nessun dato inventato presentato come vero

## Verifiche e autovalutazione (23/12/2026)

- `scripts/test-sites.mjs --only=pila`: PASS (console pulita, zero 404, desktop e telefono). Trascinamento, frecce, clic, Esc, filtro e
  scelta dell'attività provati con Playwright. Cartella di circa 5 MB, filmati fra 0,2 e 0,7 MB.
- Guardate le schermate 1280x720, 1024x768, 390x844 e la versione ferma.
- **Voto: 9/10.** Punti forti: la hero si capisce da sola, le schede mostrano lavori veri, il passaggio appunti → bozza →
  struttura → sito online spiega il mestiere senza parole.
- **Limiti**: durante il lancio iniziale (circa un secondo) le schede passano dietro al titolo; a metà volo fra una scheda e l'altra
  il testo sparisce per un momento; i filmati sono a 20 fotogrammi al secondo;
  le schermate sono una fotografia di oggi: se quei siti cambiano, vanno ricatturate.
- **Non verificato**: fluidità su scheda grafica e telefoni reali (qui solo GPU software), Safari, giroscopio.
