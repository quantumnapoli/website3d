# Tuffo — prototipo del tuffo nell'acqua

**Stato**: prototipo con tuffo + scroll (lattina scomposta, frigo da 12, finale); non è in `sites.json`. Brand e gusti di fantasia (nessun prodotto reale).

## Prompt del committente (testuale)

> si può rifare uguale? ma mi dici come sono fatte le lattine?
> e il tuffo nell'acqua lo riusciamo a fare uguale?
> si (cioè: brand di fantasia dichiarato, due gusti di colore diverso, test del solo tuffo)

## Cosa dimostra (versione 2, rifatta dopo il feedback "fa schifo, rifalla come il video")

Quattro lattine (Arancia amara & rosmarino, Mirtillo & limone, Cetriolo & menta, Lampone & rosa) che galleggiano
nell'acqua, si muovono da sole, si tuffano e cambiano gusto.

- **Etichette e fette**: generate con **Nano Banana 3** (Higgsfield, `nano_banana_3`), senza testo; marchio e nome
  del gusto sono aggiunti nel codice. File in `media/` (`label-*.jpg`, `slice-*.webp` con trasparenza).
  Deroga motivata alla regola dei video Higgsfield: qui il prodotto è 3D in tempo reale, non serve un video.
- **Lattina**: profilo 330 ml in `LatheGeometry` (fondo bombato, collo, bordo, coperchio con linguetta forata e rivetto),
  metallo PBR con ambiente procedurale tinto dal gusto, condensa da mappa delle normali generata (gocce e scie).
- **Acqua "ad acquario"**: pelo in prospettiva con onde, riflesso planare (lattina specchiata in un render target),
  fresnel e scintille; sotto il vetro frontale la parte sommersa rifratta e ingrandita, caustiche, raggi, bolle.
- **Movimento autonomo**: galleggia, oscilla, ruota, ogni tanto si immerge; ogni 7,5 s cambia gusto da sola
  (si ferma per 9 s dopo ogni interazione).
- **Cambio gusto**: la lattina salta e si tuffa con corona di schizzi, il liquido del nuovo gusto sale a tutto schermo
  con le fette che cadono, poi la nuova lattina riemerge con i cerchi sull'acqua.
- **Interazione**: afferra la lattina (anche al tocco), agitala per far salire la frizzantezza, lasciala cadere per lo schizzo.
  Frecce ← → per cambiare gusto.
- Test deterministici: `__tuffo.fixed(1/30)` fa avanzare scena e GSAP di un passo fisso a fotogramma.

## Sezioni sotto il tuffo

1. **Com'è fatta**: la lattina esce dall'acqua e si scompone (coperchio, linguetta, corpo, fondo) mentre ruota.
2. **Il tuo frigo**: scatola da 12 con i quattro gusti, miniature renderizzate dalla lattina 3D; nessun prezzo né ordine.
3. **Finale**: «Rivedi il tuffo».

## Da fare per farne un sito

- [ ] Brand, gusti, testi e CTA veri (dal committente)
- [ ] Misura degli FPS su GPU reale (finora provato solo con rendering software)
- [ ] `sites.json` con `sector`, test con `scripts/test-sites.mjs`

Online: https://tuffo-3d-concept.netlify.app (sito Netlify `0470e0cd-ccca-4e92-87c8-d24c8cdb66ca`, deploy manuale da zip).
