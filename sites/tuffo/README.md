# Tuffo — prototipo del tuffo nell'acqua

**Stato**: prototipo con tuffo + scroll (lattina scomposta, frigo da 12, finale); non è in `sites.json`. Brand e gusti di fantasia (nessun prodotto reale).

## Prompt del committente (testuale)

> si può rifare uguale? ma mi dici come sono fatte le lattine?
> e il tuffo nell'acqua lo riusciamo a fare uguale?
> si (cioè: brand di fantasia dichiarato, due gusti di colore diverso, test del solo tuffo)

## Cosa dimostra

Una lattina procedurale (Three.js, solo codice) che al cambio di gusto si tuffa nell'acqua:
caduta inclinata → impatto con schizzi e frutta → l'acqua sale e riempie lo schermo → cambio di gusto → riemersione con onde.

- Deroga come la Vol. 02: nessun video, foto o immagine AI; etichette e frutta disegnate su canvas.
- Schizzi e frutta sono **analitici** rispetto al tempo dall'impatto: la timeline GSAP si può fermare e cercare
  (`window.__tuffo.dive('mirtillo', { paused: true })`, poi `window.__tuffo.tl.time(t)`).
- Acqua: shader a schermo intero disegnato dopo la lattina; il riflesso è una seconda lattina specchiata e tagliata al pelo dell'acqua.
- Mobile: DPR ≤ 1.5, meno gocce, camera più lontana in verticale.

## Sezioni sotto il tuffo

1. **Com'è fatta**: sezione pinnata, la lattina esce dall'acqua e si scompone (coperchio, linguetta, corpo, fondo) mentre ruota; tre didascalie legate allo scroll.
2. **Il tuo frigo**: scatola da 12 da riempire con i due gusti (`+`/`−`, «Riempi a caso»); nessun prezzo, nessun ordine reale.
3. **Finale**: «Rivedi il tuffo» riporta in cima. Le sezioni opache coprono il canvas, che smette di renderizzare.

## Da fare per farne un sito

- [ ] Brand, gusti, testi e CTA veri (dal committente)
- [ ] Misura degli FPS su GPU reale (finora provato solo con rendering software)
- [ ] `sites.json` con `sector`, test con `scripts/test-sites.mjs`
