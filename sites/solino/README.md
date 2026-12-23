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
- **Segno**: `solino` in Jost, minuscolo; l'ultima «o» è un bottone a quattro fori. Da solo, il bottone fa da icona e da sigillo.
- **Colori**: le quattro tele su fondi presi dagli abbinamenti: cuoio `#c9793f`, verde bottiglia `#174438`, bordeaux `#6d1f2c`, grigio perla `#c3cbd0`.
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
| Apertura | Le quattro camicie piegate si aprono a ventaglio e fluttuano, con bottoni sospesi. Una frase dice che cosa si vende. |
| Orizzontale | Fusione dei nostri due migliori: **Tondo** (prodotto più veloce del foglio, gira mentre scorre) e **Valico** (nome gigante, il mondo cambia colore). In più: bordo delle stanze a punta di colletto e una cucitura che si cuce, con l'ago, man mano che si scorre. |
| Apertura della camicia | La camicia si volta di 90°, poi si spiega davvero in 3D: prima il fondo, poi le maniche. |
| Addosso | La camicia va sul modello e la foto si apre dal petto. Gli altri tre colori entrano dal centro, come una fila di bottoni. |
| A mano | Taglio con le forbici; bottone cucito in macro, legato allo scorrimento. |
| Iniziali | Chi guarda scrive le sue iniziali e le vede ricamate: due caratteri, cinque fili, quattro tele. |
| Misure, ordine | Cinque misure disegnate sulla camicia; ordine dimostrativo. |

Da ogni stanza «Apri la camicia» porta all'apertura con quel colore. Senza WebGL o con movimento ridotto c'è un elenco fermo.

**Tecnica**: `scena.js`, maglia fitta con la foto sopra; il vertex shader l'avvolge su cilindri lungo tre linee di piega. I quattro colori
derivano da **una sola foto** bianca, ritinta: stessa piega, stessa luce. Il taschino dell'originale è stato tolto per coerenza con la piegata.
Le etichette nel collo erano vuote: il marchio è stato inserito dopo. I modelli indossano camicie già di quel colore: **nessuna foto di persona è stata ritoccata**.

## Quando ci saranno i crediti: 2 generazioni per camicia, poi il 3D

Da fare **solo dopo il via del committente**. Preventivo da chiedere allo strumento prima di partire.

1. **Dalla piegata all'aperta** (primo fotogramma `media/piegata-<colore>.webp`, ultimo `media/aperta-<colore>.webp`), MAGI-2, 16:9 e 9:16:
   *Single continuous locked-off shot. A neatly folded <colour> dress shirt floats upright against a plain <room colour> background. It gently unfolds by itself:
   the lower half drops down, then both sleeves swing out from behind, and the fabric settles with soft natural folds. Real cotton weight, soft side light. No cuts, no hands, no text, no logo.*
2. **Dall'aperta all'indossata** (primo fotogramma = ultimo della 1):
   *Single continuous shot. The floating <colour> shirt fills out as an adult man steps into it from behind; he slides his arms into the sleeves, buttons the front
   and settles the collar, then looks at the camera. Plain <room colour> studio, soft side light. No cuts, no text, no logo.*
3. **3D**: modello della camicia piegata da `piegata-<colore>`, da far girare con il dito nelle quattro stanze al posto dell'immagine.

Le due clip prendono il posto di `scena.disegna` tra il 42% e il 73% del palco (`FA` in `main.js`); nastro, foto e testi restano come sono.

## Materiali e licenze (Envato Elements, progetto «Solino», 23/12/2026)

| File | Elemento | Licenza |
|---|---|---|
| `piegata-*`, `aperta-*`, `polso-*`, `dettaglio-*`, `bottone.webp` | foto 7a9a3b58-237d-444f-95f2-1f75b7269559 | 350bbd32-4e70-4bb5-8095-85fe2640e0a3 |
| `uomo-bianco*` | foto c4110b3e-8f3d-49e6-a521-f4110a2c59d3 | fc8dca04-a064-4f57-91d9-714e98ee6b84 |
| `uomo-blu*` | foto 739d120d-649e-44cc-8b47-3e3a9190db9d | d6d0fe2f-0448-417e-9545-79f330209f62 |
| `uomo-celeste*` | foto f268a453-2882-4590-8d1c-593ed7743c1c | 67f76072-e19d-43d3-b2ab-e60924f27a69 |
| `uomo-nero*` | foto 38ed0d16-4341-439d-bf8e-78d07f7556f3 | 1e38823e-83ce-4afd-8a62-f525a6eac480 |
| `bottone*.mp4` | video 8abf076b-12b0-45e8-8edf-2fdf655a2180 | 718e00bf-005d-471b-872f-fcef2152cc16 |
| `taglio.mp4` | video 1a6aded3-695a-4ba3-a1f9-e72d1f19f7ea | c5b7eab6-b182-415b-831f-7e8a78ec024e |
| `music.mp3` | «Italian Luxury Deep» 3ebf894d-0645-468f-b18f-7c31930ea8fb | 3f9f4cf6-10b4-4fe5-be37-2c93f436a4da |
| `sfx-apri.mp3` | «Short Sleeve Shirt Unfold» 3fc924c1-5085-44fe-b156-0558c392eca5 | 22ac732e-2650-498b-9c08-c3361513f3a8 |

## Verifiche

Test automatico superato su desktop e mobile; aperture, scelte colore, iniziali e ordine provati nel browser. Nessun fotogramma fuori posto durante l’apertura.
Non verificati: fluidità su telefono reale, Safari/iOS, ascolto dell’audio.

## Deroghe

- Video non generati: per ora riprese reali con licenza, non MAGI-2 (vedi vincolo sopra).
- Nessun sistema di particelle: al suo posto i bottoni sospesi e la cucitura.
