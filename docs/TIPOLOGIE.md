# Tipologie di sito con video agganciati

> Il catalogo per i clienti con tutte le tipologie (anche 3D e tipografiche) è `sites/tipologie/`:
> qui sono descritte nel dettaglio quelle a video agganciati (03 e 04 del catalogo).

Due modi di raccontare un prodotto con video che seguono lo scroll. Il README del progetto dichiara quale
si usa (campo **Tipologia** nella sezione Video). Le regole generali restano: piano sequenza, nessun testo
nei frame, Happy Wan 480p e Nano Banana 3 1k di default (`docs/BRIEF.md` §5), verifica con `scripts/check-video.sh`.

## La catena agganciata (vale per entrambe)

1. Si generano prima le **immagini chiave** A, B, C, … con Nano Banana 3: stesso set, stessa luce, stessa palette.
   La prima fa da `image_references` per le altre, così restano coerenti.
2. I **film** vanno da un'immagine chiave all'altra: `start_image` = A, `end_image` = B; il film successivo parte
   dall'**ultimo fotogramma reale** del precedente (`<nome>-last.jpg` di `check-video.sh`), non dall'immagine pianificata.
3. I **loop** hanno la stessa immagine come primo e ultimo fotogramma: coprono le pause (hero, finale) e costano poco.
4. Una sola trasformazione fisica per film (cade, si apre, si versa, si separa): niente dissolvenze, mai.
5. Il codice anima solo l'interfaccia: testi, etichette, passaggi di sezione, CTA.

Costo indicativo con Happy Wan 480p: 1 credito al secondo; immagini 0,5 crediti. Una catena da 3–4 video
(~25 s in tutto) costa ~30 crediti a passata e ~80–100 con i tentativi.

---

## Tipologia 1 — Scena a tutto schermo

Riferimento: LEAF / STILL (matcha, macina in pietra). Il video riempie lo schermo con il suo ambiente
(tavolo, stanza, luce) e la camera si muove dentro la scena; il testo sta sopra.

- Schema tipico: loop hero → film (segue lo scroll) → loop finale → pannello shop su immagine fissa.
- Il video è adattato "a copertura" (cover); su mobile sta in basso e sopra si estende una **parete** del colore
  campionato dal bordo del video, con una sfumatura, così non si vede il bordo.
- Ai bordi i clip generati possono avere righe più scure: si ingrandisce il riquadro dell'1–2 % (bleed).
- Lo scrub usa video all-intra (`scripts/encode-scrub.sh`). Il 480p qui si nota di più, perché il video
  copre tutto lo schermo: per la versione finale si valuta l'upscale della sola clip scelta.

Quando sceglierla: prodotti che vivono in un ambiente (hotel, cantina, ristorante, laboratorio, interni).

---

## Tipologia 2 — Prodotto su fondo pieno

Riferimento: BAAN street kitchen (pad thai: forchettata → esplosione degli ingredienti → piatto).
Niente ambiente: solo il prodotto su colori pieni, una sezione per colore, tipografia grande, etichette
con linee di richiamo sulle parti del prodotto. Il 480p si nota meno perché l'oggetto occupa metà schermo.

Due varianti. **Default: 2A.**

### 2A — Video generato già sul colore della sezione (default)

- Ogni sezione ha il suo colore pieno e il suo video, generato **sullo stesso colore**.
  Nel prompt: `on a perfectly flat, uniform solid background of exact color #RRGGBB, no gradient,
  no vignette, no floor, no horizon, no cast shadow on the background`. L'immagine chiave va generata
  con lo stesso colore, perché il video lo eredita dal primo fotogramma.
- **Il colore della pagina si prende dal video, non dal brief**: dopo il render si campiona il fondo
  (angoli e bordi dell'ultimo fotogramma) e quello diventa il `background` della sezione. I modelli non
  tengono l'esadecimale esatto e la compressione lo sposta: senza campionamento si vede il rettangolo.
- Come rete di sicurezza: sfumatura radiale ai bordi del video verso il colore della sezione.
- L'oggetto **non attraversa** il passaggio tra due colori: il cambio di sezione avviene quando l'oggetto
  è uscito dall'inquadratura o è al centro di un movimento che si chiude nella sezione stessa.
- Nessuna post-produzione oltre a quella normale: costo e peso come la tipologia 1.

### 2B — Video scontornato (solo se il concept lo chiede)

Serve solo quando l'oggetto deve **passare sopra il cambio di colore** tra le sezioni o galleggiare sopra
testi e altri elementi. È quello che fa BAAN: video girato su green screen, chroma key, oggetto con
trasparenza disegnato sopra la pagina.

- Fondo del video: verde chroma pieno; **blu o magenta se il prodotto contiene verde** (erbe, lime, matcha,
  vino bianco), altrimenti il chroma key si porta via anche il cibo. In BAAN l'erba cipollina è diventata vuota.
- Difetti da controllare a ogni render: aloni colorati sui bordi (spill), parti del prodotto bucate, bordi
  che tremolano tra un fotogramma e l'altro. Si corregge con despill e con un bordo eroso di 1 px.
- Formato in pagina: sequenza di fotogrammi WebP con alfa disegnata su canvas (lo scrub resta preciso
  in entrambe le direzioni). Il motore condiviso oggi non ha questo lettore: va aggiunto in `shared/engine/`
  la prima volta che serve. Il peso è maggiore di un mp4: tenere le sequenze sotto i limiti di `docs/BRIEF.md`.
- Costo in crediti uguale a 2A; costa di più in lavoro e in peso della pagina.

---

## Come scegliere

| Domanda | Tipologia |
|---|---|
| Il prodotto ha bisogno del suo ambiente (luce, materiali, luogo)? | 1 |
| Il prodotto è fatto di parti da mostrare (ingredienti, strati, componenti)? | 2A |
| L'oggetto deve attraversare i cambi di colore o passare sopra il testo? | 2B |
| Budget e tempi stretti | 1 o 2A |
