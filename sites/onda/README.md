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

## Revisione 3 — una coreografia per sezione, profondità, ispezione del pezzo

> le onde devono essere diverse per ognuno, deve sembrare. un 3d quindi devi mettere le ombre che si avvicinano e si allontantno
> fai qualcosa di wow, una per ogni sezione!
>
> dammi anche la possibilità di far girare o ingrandire ogni singolo pezzo

- **Tazze — giostra**: anello in profondità, i bicchieri vengono avanti e tornano dietro girando su se stessi.
- **Tazzine — corrente**: la fila serpeggia avanti e indietro (asse z), le tazzine restano dritte e seguono la direzione.
- **Bottiglie — onda lunga**: una cresta attraversa la fila, solleva una bottiglia alla volta e la porta verso chi guarda.
- **Lattine — ola**: due file sfalsate, ogni lattina salta al passaggio dell'onda, fa un giro in aria e atterra schiacciandosi.
- **Ombre**: camera più alta (pavimento in prospettiva); per ogni pezzo un'ombra di contatto che si stringe e scurisce
  vicino a terra e si allarga e sfuma quando sale; su desktop anche l'ombra vera della luce principale sul pavimento.
- **Ispezione**: tocco/clic su un pezzo → viene in primo piano, gli altri scendono; trascinamento per ruotare (con inerzia),
  rotella / pizzico / pulsanti + − per lo zoom, Chiudi o Esc per rimetterlo sull'onda.

## Revisione 4 — realismo dei prodotti e cambio di font

Richiesta: «Dobbiamo migliorare drasticamente la parte dei prodotti che devono essere più realistiche» e «Togli quel font».

- **Luce da studio reale:** HDRI CC0 di Poly Haven (studio, dal pacchetto npm `@pmndrs/assets`), in `media/studio.exr`,
  caricato con `EXRLoader` e PMREM. Serve solo per luce e riflessi: non è un'immagine generata né visibile come sfondo.
  Se non si carica resta l'ambiente procedurale.
- **Vetro vero:** bottiglie in `MeshPhysicalMaterial` con trasmissione, IOR 1,52, attenuazione colorata (verde, ambra) e
  dispersione sul vetro bianco; il canvas è opaco e il suo sfondo segue il colore della pagina, come la trasmissione richiede.
- **Tone mapping Neutral** per colori fedeli alle grafiche; ombre di contatto per ogni pezzo più ombre reali su desktop.
- **Particelle:** chicchi con il solco a S, acini, coni di luppolo a squame; crema dell'espresso color nocciola.
- **Font:** via il Bodoni Moda; titoli ed etichette in **Bricolage Grotesque**, testi in Manrope.
- Addon Three.js aggiunti al motore condiviso: `shared/vendor/three-addons/` (EXRLoader, fflate; licenza MIT).

## Pubblicazione

- Netlify: `onda-3d-concept` → https://onda-3d-concept.netlify.app (deploy via API con zip della cartella).
