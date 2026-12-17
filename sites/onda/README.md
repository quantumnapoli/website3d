# Onda — Prodotti sull'onda

## Prompt del progetto

> Possiamo fare una hero con dei prodotti del genere che si muovono in 3D, che scrollano in orizzontale come se fosse una specie di onda? Fallo e poi pubblicalo su Netlify.
>
> non generare nessuna immagine, Utilizzare CreateJS. Vedi tu come farlo, però mi serve una cosa del genere; magari riprendi delle bottiglie di vino fatte bene, con questo scroll.

(Riferimento allegato: hero con bicchieri da caffè da asporto inclinati, sfondo crema, titolo in basso a sinistra.)

> Fai più hero uno sotto all'altro:
> 1. Uno con queste tazze
> 2. Uno con delle tazzine da caffè
> 3. Uno con bottiglie
> 4. Uno con lattine di birra

## Dati del progetto

- **Brand**: "Onda", brand di fantasia (nessun brand reale indicato dal committente). Nessun prezzo, premio, indirizzo o dato di prodotto.
- **Settore**: `beverage` (caffè, vino, birra)
- **Materiali forniti**: solo lo screenshot di riferimento; nessuna immagine generata né usata.
- **Libreria**: "CreateJS" è stato interpretato come Three.js (CreateJS/EaselJS è solo 2D e non fa modelli 3D); stack della repo.

## Concept

- **Idea portante**: quattro hero sticky impilate; in ognuna otto prodotti 3D scorrono in orizzontale su un'onda sinusoidale
  (altezza, profondità e inclinazione seguono la pendenza dell'onda). Lo scroll verticale fa avanzare la fila; più veloce si scorre, più l'onda si alza.
- **Prodotti** (tutti procedurali, solo codice): bicchieri di carta con coperchio, tazzine in porcellana con piattino e crema,
  bottiglie bordolesi e borgognotte (vetro scuro e chiaro con vino visibile, capsula, etichetta), lattine in alluminio con linguetta.
  Grafiche disegnate su canvas al caricamento.
- **Interazioni**: trascinamento orizzontale con inerzia (mouse e touch, `touch-action: pan-y`), scroll orizzontale da trackpad,
  hover che solleva il prodotto, clic che lo fa ruotare di un giro. Il nome del prodotto al centro si aggiorna con contatore e barra.
- **Particelle**: chicchi di caffè, acini d'uva, luppolo, su tre profondità in parallax.
- **Transizioni**: la scena 3D segue lo stage sticky (entra dal basso ed esce in alto con la pagina); colore di sfondo e tema del testo cambiano per hero.
- **Video**: nessuno, su richiesta esplicita ("non generare nessuna immagine"). Deroga a PROMPT-BASE decisa dal committente.
- **Call to action**: no.

## Revisione 2 — onda più morbida, oggetti più reali

> bene, ma l'onda è un po' troppo, dovrebbe essere più morbida e poi tutte gli oggetti dovrebbero essere più reali, come possiamo fare?

- **Onda**: ampiezza dimezzata, onda lunga (circa una cresta e mezza sullo schermo), inclinazioni e oscillazioni ridotte,
  inseguimento dello scroll esponenziale e lento, spinta della velocità limitata.
- **Luce**: studio con gradiente e softbox, rimbalzo caldo dal basso, ombre morbide tra gli oggetti (solo desktop).
- **Bicchieri**: carta con fibra in rilievo, giunta laterale, fondo rientrante, coperchio a gradini.
- **Tazzine**: profilo unico con bordo spesso e filo oro, manico modellato, piede, crema tigrata in rilievo.
- **Bottiglie**: vetro chiaro con effetto Fresnel e spessore, fondo rientrante, vino più denso, oro a caldo sulle etichette, capsula zigrinata.
- **Lattine**: alluminio spazzolato (anisotropia), collo a gradini, linguetta vera, condensa in rilievo sulla stampa.

## Pubblicazione

- Netlify: `onda-3d-concept` → https://onda-3d-concept.netlify.app (deploy via API con zip della cartella).
