# CARTAFITTA, quaderni e libri cuciti a mano

Marchio di fantasia. Rifatto da zero nella collezione Vol. 09 (`docs/COLLECTION-VOL9.md`, scheda di Cartafitta).

## Prompt del committente (testuale, 27/12/2026)

> controlla gli ultimi 20 siti su netlify, cerca di capire se a parte assoumanoidi e humaniide, tutti gli altri se li puoi migliorare drasticamente, sono dei siti basic che mi metto vergogna di fare vedere... dai per favore rifall8 meglio tutto e 20

## Concept

Il sito è un quaderno cucito a sinistra. Ogni sezione è un foglio e lo scroll lo volta davvero, con il rovescio colorato e l'angolo già sollevato.
Il dorso resta sempre in vista: è tela fotografata, e il filo fa un punto in più a ogni foglio.
**Il gesto**: marmorizzi la tua copertina. Gocce, pettine, stilo; poi appoggi il foglio, la pagina si volta con sopra il tuo disegno e la carta va a stendersi sul quaderno bianco. Il disegno resta tuo fino al modulo e si salva come immagine.

| Foglio | Cosa succede |
|---|---|
| Cima | le pagine tornano giù a ventaglio, il quaderno si chiude, arriva la frase. Scorrendo si apre di nuovo |
| Carta | la pila diventa bianca e resta colorata solo la carta che tocchi. La scelta arriva fino al modulo |
| Cucitura | l'ago entra, aggancia, tira: tre passi legati allo scroll |
| Tela | scaffale vero: tocchi un quaderno e il dorso del sito prende quella tela |
| Copertina | la vasca: tocca, tieni premuto, trascina. Cinque inchiostri, due attrezzi, tre disegni della tradizione |
| Il tuo quaderno | il foglio atterra sulla copertina. Lo trascini per scegliere il pezzo, cambi tela, salvi |
| Restauro | una linea parallela al dorso passa dal libro rotto a quello riparato |
| Scatole | scorri o indica una forma: si accende solo quella |
| Corsi, Domande, Chiedi | due corsi, quattro domande vere, modulo con la tua copertina e il riepilogo delle scelte |

## Come è fatto

- `sfoglia.js`: la piega. La parte piatta della pagina è HTML vero, ritagliato con `clip-path` lungo il bordo del cilindro; il foglio che si alza, il rovescio e le ombre sono uno shader su un solo canvas trasparente. A metà girata la pagina cade da sola dal lato più vicino (`?ferma` lo disattiva per le prove).
- `vasca.js`: la marmorizzazione. Non è un fluido generico: ogni goccia e ogni dente è un'operazione che conserva l'area, tenuta in un elenco. Il colore di un punto si trova risalendo l'elenco. Così i bordi restano netti, Annulla è esatto, gli inchiostri si cambiano a disegno fatto e la carta si salva più grande dello schermo.
- `stampa.js`: omografia con i quattro angoli misurati in `media/MEDIA.md`, tela del dorso e composizione dell'immagine da salvare.
- `main.js`: regia. Motore `shared/engine/film/`. Niente Three.js. Canvas WebGL: cinque.
- Media: Muse Image 2.0 e Muse Video 2.0, elenco e job in `media/MEDIA.md`. Crediti: 19,5.
- Carattere: Alegreya Sans (SIL OFL, `fonts/LICENSE-alegreya-sans.txt`), pesi 400 e 800.

## Scelte diverse dalla scheda o dalle regole

- La scheda mette vasca e quaderno finito prima di ago e filo. Qui l'ordine è quello in cui il quaderno si fa: carta, cucitura, tela, copertina.
- Sulla vasca il dito disegna e non scorre la pagina, altrimenti il pettine in verticale sarebbe impossibile. Sopra e sotto si scorre, e l'angolo in basso volta comunque.
- La pila bianca e le nove maschere della carta sono preparate prima: separarle al volo lasciava bordi sporchi.
- Nella cucitura lo scroll salta i fotogrammi fra 64 e 87, dove entra un filo di troppo.

## Checklist

- [x] Regola dei tre secondi: quaderno grande e frase concreta nella prima schermata
- [x] Desktop 1440, 1920, 1366 × 640 e 1180 × 820; tablet; telefono 390 e 375 × 667
- [x] Mouse, tocco e tastiera (nella vasca: frecce, spazio, Maiuscole e frecce)
- [x] Movimento ridotto: fogli uno sotto l'altro, niente sfoglio né gesti automatici
- [x] Pagina senza WebGL: restano foto, testi, scelte e modulo
- [x] Nessun errore in console, nessuno scroll orizzontale
- [x] Nessun dato inventato spacciato per vero; `noindex`; modulo di prova
- [ ] Prova su telefoni veri e Safari
- [ ] Fluidità della vasca su schede grafiche vere: qui il WebGL gira in software
