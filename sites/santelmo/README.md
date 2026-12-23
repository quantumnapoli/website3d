# PIROTECNICA SANTELMO: spettacoli di fuochi d'artificio

> Collezione Vol. 04, seconda versione (la prima si chiamava BOTTO). Valgono anche `docs/COLLECTION-VOL4.md`, `docs/PROMPT-BASE.md` e `docs/BRIEF.md`.

## Prompt del progetto

Vale il prompt della collezione, riportato testuale in `docs/COLLECTION-VOL4.md`, più l'idea approvata dal committente:

> Tocchi il cielo e parte un fuoco. Le scintille disegnano forme e parole e si riflettono sul mare. Nel finale componi il tuo spettacolo.

## Prompt della seconda versione

Dal messaggio del committente, le parti che riguardano questo sito:

> Devi entrare nell'ottica che vendiamo siti wow che sono riconoscibili subito. Non possiamo scrivere frasi a cazzo.

> Dobbiamo fare, per esempio, il "Botto" era simpatico, ma devi far capire che magari è una società che fa fuochi d'artificio. Poi dopo scorri, magari fai una hero simpatica che fa esplodere il loro logo. Ehm, non la chiamare "Botto", ma chiamala in un altro modo. A quel punto c'è tutto il lavoro che hai fatto.
>
> Però c'è sempre una hero fatta bene, dove gli elementi magari fluttuano e c'è una frase che ti fa capire di che stiamo parlando.

## Dati del progetto

- **Brand**: Pirotecnica Santelmo (di fantasia, dichiarato in fondo alla pagina)
- **Settore**: events (spettacoli pirotecnici)
- **Informazioni verificate**: nessuna, il brand non esiste. Niente prezzi, premi, clienti, recapiti, anni di attività.
- **Non verificato**: se esista un'azienda reale con un nome simile. Da controllare prima di un uso commerciale.

## Storyboard

| Scena | Cosa succede |
|---|---|
| **1. Hero** | Logo in rilievo con la miccia accesa, «Spettacoli di fuochi d'artificio per matrimoni, feste patronali e concerti», due pulsanti, sfere, razzi, girandole e candele che fluttuano sul golfo di notte, un fuoco lontano ogni tanto. |
| **2. Il logo esplode** | Lo scroll brucia la miccia, gli oggetti decollano, il logo si rompe in migliaia di scintille, diventa un fuoco enorme e si ricompone in SANTELMO nel cielo. Tornando su si riavvolge. |
| **3. Servizi** | Matrimoni, Feste patronali, Concerti ed eventi: foto, descrizione, tre punti concreti e un fuoco che esce dalla cornice. |
| **4. Sette fuochi** | Uno per volta, guidati dallo scroll, con nome e spiegazione semplice. |
| **5. Tocca il cielo** | Dove si tocca parte un fuoco. |
| **6. I vostri nomi** | Fino a 12 caratteri scritti nel cielo, oppure cuore, stella, luna, pesce. |
| **7. Confezionati a mano** | Foto delle mani, testo sobrio, nessun dettaglio costruttivo. |
| **8. Componi il tuo spettacolo** | Griglia 7 fuochi per 12 secondi, istruzione di una riga, link condivisibile (`#p=`). |
| **9. Lo spettacolo** | Visto da dietro il pubblico, con gran finale. |
| **10. Come funziona** | Sopralluogo, progetto, permessi, spettacolo, con la miccia che corre. |
| **11. Raccontaci la tua festa** | Modulo dimostrativo: non invia e non salva nulla, e lo dice. |

## Materiali in `media/`

- `golfo.webp`, `mani.webp`, `pubblico.webp` (non caricata dalla pagina), `platea.webp` (ritaglio di `pubblico.webp`), `matrimoni.webp`, `feste.webp`, `concerti.webp`: immagini generate.
- `oggetto-*.webp`: fotografie degli oggetti 3D del sito, usate in «Come funziona».
- `thumb.jpg`: la hero vera, senza pulsanti e menu, con due fuochi accesi.

## Musica ed effetti (Envato Elements, licenza registrata a «BOTTO, poi Pirotecnica Santelmo»)

| file | titolo | autore | Envato | ID licenza |
|---|---|---|---|---|
| `music.mp3` (loop 200,63 s) | Wonder | OhmLab | [scheda](https://app.envato.com/music/74050260-88d5-4f49-9df7-02a9c33f550e) | `7ef8dbd3-a25e-4b21-b972-3934eef9ae7d` |
| `sfx-lancio.mp3` (salita e scoppio, 4,5 s) | Single Firework Launch and Explosion | Sound-Ideas | [scheda](https://app.envato.com/sound-effects/390aa80e-e4cf-49f2-9a2d-2a59d91badb8) | `0ae47e8a-2ffe-42ba-a5a7-bf76fb490cd7` |
| `sfx-scoppio.mp3` | Single Firework Explosion Bang | AetherFX | [scheda](https://app.envato.com/sound-effects/a5eb4c86-997a-420f-b2b4-a13c6a109fbf) | `5369ede8-8917-48ae-b917-3a32b20a516a` |

## Scelte tecniche

- `logo.js`: tracciati del marchio, usati per l'SVG, per il rilievo 3D e per seminare le scintille.
- `oggetti.js`: logo, miccia e oggetti con antialias proprio, composti sopra il cielo; scintille del logo (7200, 2500 su mobile) in funzione dello scroll. Su mobile la scritta nel cielo usa l'alfabeto a tratto unico, più leggibile.
- `shader.js`, `fuochi.js`: posizione delle scintille come funzione analitica del tempo, quindi riavvolgibile; numero fisso di fuochi; bloom, fumo e riflesso sul mare.
- `lettere.js`: alfabeto a tratto unico. `suono.js`: massimo 6 voci, solo con l'audio acceso.
- Leggibilità: velo scuro dietro menu e testi sull'acqua; il cielo si libera prima di scrivere un nome; la testata diventa di carta sopra le sezioni chiare.
- DPR massimo 1,5 (1,25 su mobile), qualità adattiva, render fermo quando una sezione opaca copre la scena.
- `prefers-reduced-motion`: tempo rallentato e meno lanci. Senza WebGL: logo SVG, foto e testi, senza le parti interattive.
- Prove: `?clock=manual` ferma l'orologio, `__santelmo.passo(secondi)` lo fa avanzare.
- Deroga: nessun video (Vol. 04).

## Checklist

- [x] Si capisce subito l'attività: nome, frase, oggetti del mestiere
- [x] Schermate guardate a 1280x720 e 390x844 per tutte le sezioni; a campione a 1440x900, 1280x600 e 820x1180
- [x] Clic e tastiera su «Lancia», griglia (spazio, frecce), nome personalizzato, link nell'hash, spettacolo, modulo
- [x] `prefers-reduced-motion` (hero, esplosione, scritta) e pagina senza WebGL
- [x] `scripts/test-sites.mjs --only=santelmo`: superato
- [x] Testi in italiano, `noindex`, marchio di fantasia e modulo dimostrativo dichiarati

## Autovalutazione

Riconoscibilità 9,5 · impatto visivo 9,5 · fedeltà alla richiesta 9 · testi 9 · mobile 8,5 · complessivo 9.
Fluidità: **senza voto**, non misurabile qui.

Limiti e cose non verificate:
- fotogrammi al secondo su GPU e telefoni veri: la macchina di prova ha solo rendering software;
- Safari e iOS; dita vere sullo schermo (il tocco è simulato); lettori di schermo; bilanciamento dell'audio all'ascolto;
- la pagina è lunga circa 25 schermate su desktop e 24 su mobile: chi ha fretta usa il menu.
