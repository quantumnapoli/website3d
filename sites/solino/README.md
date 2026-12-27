# SOLINO — Camicie da uomo cucite a mano

Marchio **di fantasia**. Sito dimostrativo, `noindex`, nessun ordine reale.

## Prompt del progetto (committente, 23/12/2026, testuale)

> Ora vediamo quelli di dopo. Però prendi il miglior scrolling orizzontale che abbiamo fatto. Strafigo.
>
> Dobbiamo fare un brand di camicie. Le 4 camicie saranno già piegate con colori bianco, blu celeste e nero. L'obiettivo è creare un brand e far salire questo brand. Crea proprio un brand di camicie. Faranno solo camicie fatte a mano. Dobbiamo scrivere, poi magari passiamo ai passaggi da 2 generazioni e quindi creare poi anche un 3D dopo, perché poi non abbiamo crediti su X-Field, dove la camicia passerà dal carrello all'apertura, alla messa addosso a dei modelli. Quindi l'idea è proprio questa.

Interpretazione: «carrello» = **carosello** (lo scorrimento orizzontale). Colori: bianco, blu, celeste, nero.
Vincolo in corso: **nessun uso di Higgsfield** finché il committente non lo sblocca.

## Il marchio

- **Nome**: Solino. È il colletto della camicia, in particolare quello staccabile da sera. Cercato sul web il 23/12/2026 senza trovare
  camicerie omonime; **non** è una verifica nel registro dei marchi.
- **Che cosa fa**: solo camicie da uomo, cucite a mano, sulle misure di chi le porta. Un modello, quattro colori.
- **Perché può crescere**: l'offerta si ricorda (un modello, quattro colori), si vede (la camicia piegata è la confezione, la foto e la vetrina)
  e si personalizza (le iniziali). Chi compra la bianca ha già altre tre camicie da comprare, senza riprendere le misure.
- **Segno**: `solino` in Mona Sans, minuscolo; l'ultima «o» è un bottone a quattro fori. Da solo, il bottone fa da icona e da sigillo. Le etichette
  cucite nel collo usano lo stesso carattere.
- **Carattere**: un solo carattere per tutto, **Mona Sans** variabile. Scelto perché larghezza e peso si muovono: le lettere si allargano come tela
  tirata sotto il puntatore, «Blu» si allarga e «Celeste» si stringe per riempire lo stesso spazio. Il corsivo (Pinyon Script) resta solo nel ricamo.
- **Colori**: fondi pieni dietro alle camicie: cobalto `#1b3cf2` (bianca), vermiglio `#ff5c35` (blu), inchiostro `#0c0d12` (celeste), rosa `#f4b8c9` (nera). Resto bianco.
- **Voce**: frasi corte, da banco di sartoria. Si dice che cosa si fa e come si porta. Mai «eccellenza», «lusso», «passione».
- **Tre passi di lancio**: 1) le quattro camicie e le iniziali; 2) le misure restano in archivio, così la seconda si ordina senza venire;
  3) la scatola con i quattro colori come regalo.

## Confronto con chi fa questo mestiere

Dai risultati di ricerca (23/12/2026; i siti non sono raggiungibili da questo ambiente, quindi **non** sono stati provati): Finamore, Sorelli,
Teca, Camiceria di Como, Suitsupply. L'impostazione comune del settore è il catalogo con molte varianti. Solino fa il contrario:
quattro camicie, una schermata ciascuna. Nella nostra selezione c'è già `cammarota` (camiceria vera di Napoli, galleria fotografica):
qui non c'è galleria, c'è un prodotto solo che si trasforma.

## Regia

| Scena | Che cosa succede |
|---|---|
| Apertura | Quattro camicie in fila sotto un titolo enorme. Quella sotto il puntatore si alza e dà il suo colore a tutta la schermata; se nessuno tocca, si alzano a turno. Le lettere si allargano vicino al puntatore. |
| Dall’apertura alla prima stanza | Tre camicie volano via, la bianca cade, gira e atterra nel punto esatto della stanza «Bianco». |
| Dalla camicia all’uomo | L’inquadratura entra nella tela fino al bottone, poi si allontana: la stessa tela è addosso a un uomo vero (video che avanza con lo scorrimento). |
| Da un colore all’altro | L’inquadratura si stringe in una scheda, scorre in avanti come una pellicola e rientra sulla camicia successiva, mentre il nome sale lettera per lettera. |
| A mano | La frase si accende parola per parola; il video del taglio cresce da una fessura tra le parole fino a tutto schermo. Poi quattro fasi: la parola al centro si allarga. |
| Bottoni | Bottone cucito in macro, legato allo scorrimento. |
| Iniziali | Il polso riempie la schermata. Chi guarda scrive le sue iniziali e le vede ricamate: due caratteri, cinque fili, quattro tele. |
| Misure, ordine | Cinque misure disegnate sulla camicia; nell’ordine dimostrativo la sezione prende il colore della camicia scelta. |

**Ordine**: ogni camicia fa tutta la sua storia e poi tocca alla successiva, sempre in avanti: bianco, blu, celeste, nero.
Le pastiglie dei colori portano allo stesso punto della storia di un altro colore. Con movimento ridotto c’è un elenco fermo.

**Bocciati dal committente, da non rifare**: camicie indossate in ordine inverso; camicia che si spiega in 3D (sembrava finta); cerchio che si apre dal petto
con la camicia in trasparenza; stanza che copre l’uomo con il bordo a colletto; carattere geometrico con fondo cuoio e sezioni «testo di qua, foto di là».

**Effetti GSAP** (riferimenti in `docs/gsap/`, riscritti in `moto.js` e `main.js`): 006 frase che si accende, 011 scorrimento orizzontale, 015 parole che salgono,
041 lettere che reagiscono (su telefono diventano un’onda), 039 inclinazione con il puntatore.

**Tecnica**: niente WebGL, solo foto, video e trasformazioni. Il perno dell’avvicinamento è il bottone del petto (48,25% 57,63% della foto); da vicino subentra
`tela-<colore>.webp`, ritaglio a piena definizione. I quattro colori derivano da **una sola foto** bianca, ritinta: stessa piega, stessa luce.
Le etichette nel collo erano vuote: il marchio è stato inserito dopo. I modelli indossano camicie già di quel colore: **nessuna ripresa di persona è stata ritoccata**, solo tagliata nel formato.

## Richiesta successiva del committente

> Usa video Envato

Fatto per il passaggio «addosso».

> va bene ma fa cagare, poi dobbiamo sistemare, le transioni tra camicie fanno cagare, torniamo indietor anzichè andare avanti

> Vabbè, però in generale è proprio antico. Hai messo il font a caso, cioè fa una cosa super figa, eh, GISAP a manetta, roba, capito? Che non si vede, che cos'è sto sito? Anni 80?

Da qui la versione attuale: passaggi rifatti, carattere, colori, impaginazione e movimenti nuovi. Il testo che segue vale solo se un giorno si vorranno riprese generate.

## Quando ci saranno i crediti: 2 generazioni per camicia, poi il 3D

Da fare **solo dopo il via del committente**. Preventivo da chiedere allo strumento prima di partire.

1. **Dalla piegata all'aperta** (primo fotogramma `media/piegata-<colore>.webp`, ultimo: la stessa camicia aperta, come `media/aperta-bianco.webp`), MAGI-2, 16:9 e 9:16:
   *Single continuous locked-off shot. A neatly folded <colour> dress shirt floats upright against a plain <room colour> background. It gently unfolds by itself:
   the lower half drops down, then both sleeves swing out from behind, and the fabric settles with soft natural folds. Real cotton weight, soft side light. No cuts, no hands, no text, no logo.*
2. **Dall'aperta all'indossata** (primo fotogramma = ultimo della 1):
   *Single continuous shot. The floating <colour> shirt fills out as an adult man steps into it from behind; he slides his arms into the sleeves, buttons the front
   and settles the collar, then looks at the camera. Plain <room colour> studio, soft side light. No cuts, no text, no logo.*
3. **3D**: modello della camicia piegata da `piegata-<colore>`, da far girare con il dito nelle quattro stanze al posto dell'immagine.

Le due clip prenderebbero il posto dell’avvicinamento alla tela (`FA` in `main.js`).

## Materiali e licenze (Envato Elements, progetto «Solino», 23/12/2026)

| File | Elemento | Licenza |
|---|---|---|
| `piegata-*`, `tela-*`, `aperta-bianco`, `polso-*`, `dettaglio-*`, `bottone.webp` | foto 7a9a3b58-237d-444f-95f2-1f75b7269559 | 350bbd32-4e70-4bb5-8095-85fe2640e0a3 |
| `uomo-bianco*` (video e fermi immagine) | video 4107bb20-6ad3-4e7e-a369-4f1f051dfe69 | 569a19e8-3025-475a-9949-d23b7a61a7c3 |
| `uomo-blu*` (video e fermi immagine) | video 88584d2c-0986-47d7-ba6e-a9a7b473bad0 | 136152fc-eeb7-4e34-947d-46d8bf51e796 |
| `uomo-celeste*` (video e fermi immagine) | video 46749dcd-fcf6-4c4b-aefa-3b423fa3863e | fc1f44b8-16af-4d9f-b798-f1dc92327a96 |
| `uomo-nero*` (video e fermi immagine) | video c52c93ac-07d4-493c-8880-184dfff61cde | 4083b3e4-e954-45b5-846a-0e37caa0daa1 |
| `bottone*.mp4` | video 8abf076b-12b0-45e8-8edf-2fdf655a2180 | 718e00bf-005d-471b-872f-fcef2152cc16 |
| `taglio.mp4` | video 1a6aded3-695a-4ba3-a1f9-e72d1f19f7ea | c5b7eab6-b182-415b-831f-7e8a78ec024e |
| `music.mp3` | «Italian Luxury Deep» 3ebf894d-0645-468f-b18f-7c31930ea8fb | 3f9f4cf6-10b4-4fe5-be37-2c93f436a4da |
| `sfx-apri.mp3` | «Short Sleeve Shirt Unfold» 3fc924c1-5085-44fe-b156-0558c392eca5 | 22ac732e-2650-498b-9c08-c3361513f3a8 |

Le quattro foto dei modelli usate nella prima versione (licenze dello stesso progetto) non sono più nel sito.

## Verifiche

Video dei modelli: `scripts/check-video.sh` non trova tagli né dissolvenze; l’unico salto segnalato, a 2 s nel bianco, è la manica che passa davanti
all’obiettivo, controllato fotogramma per fotogramma. Provati nel browser partendo da ognuno dei quattro colori, su desktop e telefono emulato.

Test automatico superato su desktop e mobile; passaggi, scelte colore, iniziali e ordine provati nel browser, schermate guardate una per una.
Non verificati: fluidità su telefono reale, Safari/iOS, ascolto dell’audio.

## Deroghe

- Video non generati: per ora riprese reali con licenza, non MAGI-2 (vedi vincolo sopra).
- Nessun sistema di particelle: al suo posto i bottoni sospesi.
