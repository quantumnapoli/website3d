# MONTAMONDO — cinque monumenti che si montano scorrendo

> Concept 3D senza video: il montaggio dei monumenti è il racconto. Valgono `docs/PROMPT-BASE.md` e `docs/BRIEF.md`.

## Prompt del progetto

Prompt del committente, testuale (23/12/2026), accompagnato da un'immagine («Eiffel Tower, Assembly Atlas»: la torre smontata in pezzi sospesi su fondo chiaro):

```
Copiamo l'animazione di Valico, Almeno la presentazione dei prodotti Enni crea 5 schermate che sono la creazione di 5 luoghi iconici del mondo: Torre Eiffel, Colosseo e così via. Tutti su sfondo bianco, o lo fai puntellato o lo fai in costruzione.

oguno avra un colore diverso
```

Correzione del committente dopo la prima versione, testuale:

```
No, allora, devi togliere questo 3D dietro che fa veramente cagare. Le immagini devono essere molto più fighe, non devono esserci pezzi così volanti con la torre già creata.

Sistemalo, però. Una buona base, ma devi fare un qualcosa di veramente eccezionale.
```

## Dati del progetto

- **Brand**: Montamondo (nome di fantasia, da confermare). **Settore**: `culture`. Nessun ente ufficiale coinvolto.
- **Asset**: nessuno comprato né generato con l'AI. I modelli sono disegnati in codice e fotografati con un motore di render (Cycles). Font Archivo variabile (OFL), ospitato nel sito.
- L'immagine di riferimento ha dato l'idea del montaggio; impaginazione, testi e modelli sono originali.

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

- **Modelli da vetrina**: ogni monumento è una miniatura su basetta con alberi, persone e acqua, fotografata su bianco. Un colore per monumento: Eiffel rosso ferro, Colosseo ocra, Tower Bridge blu, Taj Mahal rosa, Opera House verde acqua.
- **Apertura**: i cinque modelli finiti, sospesi e in lieve movimento, con una frase che dice cosa si fa.
- **Cantiere**: con lo scroll il terreno vuoto si riempie da terra verso l'alto. Nessun pezzo vola: niente parte prima di ciò che lo regge. Ponteggi che salgono e poi spariscono; alla fine il Tower Bridge si apre e passa un battello.
- **Contatore**: i metri mostrati sono l'altezza costruita in quel fotogramma, calcolata dal modello (`quote.js`).
- **Passaggio**: un modello esce di lato ed entra il terreno vuoto del successivo.
- **Gesti**: scorrere avanti e indietro, «Tieni premuto per smontarlo», scegliere dalla barra.
- **Finale**: i cinque insieme nella stessa scala.

## Tecnica

- 64 fotogrammi per monumento: `media/g/` (1400 px) e `media/p/` (telefono, 860 px). Si scaricano un monumento alla volta e se ne decodifica solo una finestra intorno a quello mostrato.
- `main.js`: regia. `dati.js`: testi, colori, misure. Nessun WebGL nella pagina.
- I sorgenti dei modelli e dei render stanno in `scripts/montamondo-render/` (vedi il suo README).
- Con `prefers-reduced-motion` resta l'elenco illustrato (`?fermo` per provarlo). `?subito` salta l'entrata.

## Verifiche

Computer 1280, 1366, 1440, 1920; tablet 820; telefono 390 (emulato). Non provati: telefono vero, Safari/iOS.
