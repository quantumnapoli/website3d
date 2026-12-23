# MONTAMONDO — cinque monumenti che si montano scorrendo

> Concept 3D senza video: il montaggio dei monumenti è il racconto. Valgono `docs/PROMPT-BASE.md` e `docs/BRIEF.md`.

## Prompt del progetto

Prompt del committente, testuale (23/12/2026), accompagnato da un'immagine («Eiffel Tower, Assembly Atlas»: la torre smontata in pezzi sospesi su fondo chiaro):

```
Copiamo l'animazione di Valico, Almeno la presentazione dei prodotti Enni crea 5 schermate che sono la creazione di 5 luoghi iconici del mondo: Torre Eiffel, Colosseo e così via. Tutti su sfondo bianco, o lo fai puntellato o lo fai in costruzione.

oguno avra un colore diverso
```

## Dati del progetto

- **Brand**: Montamondo (nome di fantasia, da confermare). **Settore**: `culture`. Nessun ente ufficiale coinvolto.
- **Asset**: nessuno generato o acquistato. Tutto il 3D è codice. Font Archivo variabile (OFL), ospitato nel sito.
- L'immagine di riferimento ha dato l'idea dei pezzi sospesi; impaginazione, testi e modelli sono originali.

### Dati verificati

| Monumento | Dati usati | Fonte |
|---|---|---|
| Torre Eiffel | 330 m, 1887–1889, 18.038 pezzi, 2,5 milioni di rivetti, 7.300 t | toureiffel.paris (key figures, history) |
| Colosseo | 48 m, 188 × 156 m, 80 arcate per piano, 72–80 d.C. | worldhistory.org, didatticarte.it (altre fonti: fine lavori 82) |
| Tower Bridge | 65 m, 244 m, 1886–1894, apertura fino a 83°, passerelle a 42 m | Wikipedia, pbs.org |
| Taj Mahal | 73 m con il pinnacolo, 1632–1653, basamento 95 m, minareti oltre 40 m | Wikipedia |
| Sydney Opera House | 67 m sul mare, 1959–1973, 2.194 sezioni, oltre 1 milione di piastrelle | sydneyoperahouse.com, Wikipedia |

Prima di un uso commerciale: verificare i diritti d'immagine (il Colosseo è bene culturale tutelato, il profilo dell'Opera House è un marchio registrato).

## Concept

- **Da Valico**: nome gigante in lettere 3D che sale da sotto, soggetto davanti, dati ai lati, frecce e barra in basso.
- **Di nuovo**: lo scroll monta il monumento. Puntini = il monumento che verrà; ogni pezzo che arriva spegne i suoi puntini. Gru e ponteggi lavorano e poi si smontano.
- **Passaggio**: i pezzi si staccano, restano i puntini, che volano a disegnare il monumento successivo cambiando colore.
- **Colori**: Eiffel rosso ferro, Colosseo ocra, Tower Bridge blu, Taj Mahal rosa, Opera House verde acqua.
- **Gesti**: scorrere (avanti e indietro), «Tieni premuto per smontarlo», trascinare per girare, scegliere dalla barra.
- **Finale**: i cinque insieme nella stessa scala.

## Tecnica

- `monumenti.js`: geometrie in metri, raccolte in pezzi. `scena.js`: il moto dei pezzi è nel vertex shader (dati in una texture), un solo disegno per monumento. `main.js`: regia. `dati.js`: testi, colori, inquadrature.
- Con `prefers-reduced-motion` o senza WebGL2 resta l'elenco illustrato (`?nowebgl` per provarlo). `?subito` salta l'entrata.
- Le immagini in `media/` sono scatti del modello (`__M.foto(i)` in locale).

## Verifiche

Computer 1280, 1366, 1440, 1920; tablet 820; telefono 390 (emulato). Non provati: telefono vero, Safari/iOS.
