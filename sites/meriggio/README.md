# MERIGGIO, occhiali da sole

Marchio di fantasia. Rifatto da zero nella collezione Vol. 09 (`docs/COLLECTION-VOL9.md`, scheda 1).

## Prompt del committente (testuale, 27/12/2026)

> controlla gli ultimi 20 siti su netlify, cerca di capire se a parte assoumanoidi e humaniide, tutti gli altri se li puoi migliorare drasticamente, sono dei siti basic che mi metto vergogna di fare vedere... dai per favore rifall8 meglio tutto e 20

> secondo me se utilizzi muse, che costa .25 a foto e 10 crediti per 10 secondi di video, con 500 totali se già molto largo

## Concept

Una rivista di moda estiva: intonaco, foto al vivo, colonne strette. **Lo scroll è il sole**: gira sul muro dalle otto alla sera, attraversa le lenti,
e l'ombra di uno gnomone ruota dietro a tutta la pagina, dalla prima sezione all'ultima.
**Il gesto**: «Togli il riflesso». Trascini gli occhiali sul mare accecante e dentro le lenti si vede il fondale.

| Sezione | Cosa succede |
|---|---|
| Cima | «Meriggio, occhiali da sole» è dipinto sul muro in prospettiva: l'ombra e la luce ambra gli passano sopra, l'ultima «o» si vede attraverso la lente. Lo scroll va dalle otto alle cinque |
| L'ora | cosa vuol dire meriggio, quattro righe e una foto grande |
| Mare | gli occhiali si trascinano (mouse, dito, frecce). Scendendo te li metti: il riflesso sparisce da tutto lo schermo e compaiono i pesci, i ricci, uno che nuota |
| Acetato | le quattro lastre in cima alla pila hanno il nome delle quattro montature: si toccano e portano lì |
| Montature | cambi lente e un'onda di luce attraversa la foto: cambiano occhiali, ombra e colore sul muro. Sotto, il mare visto con quella lente |
| Si regolano | tre domande («Ti scivolano? Ti stringono? Ti ballano?»): la foto va sul pezzo giusto, e la vite fa il suo quarto di giro |
| Cura | le lenti sono sporche di sale: ci passi il dito e dietro compare chi trovi nella foto dopo |
| Chi li porta | un uomo a tavola alle cinque, una donna in barca: quando il sole entra nella lente la pagina accanto si accende d'ambra |
| Dove provarli | cobalto pieno, tre campi. La montatura scelta prima è già compilata |
| Sera | lo stesso muro al tramonto, con scritto «Buonasera» |

## Scelte dove scheda e materiale non andavano d'accordo

- Il video dell'ombra in cima si ferma alle cinque (fotogramma 90): dopo, dietro il muro, il mare diventa cielo. Il tramonto (93–119) chiude la pagina come «Buonasera».
- L'acetato viene prima delle montature: le quattro lastre in cima alla pila hanno proprio i loro quattro colori.
- Prima l'uomo a tavola, poi la donna al tramonto: la pagina segue l'ora del giorno.
- Il video è 1280×720: la grana della pietra viene dalla foto grande ed è sommata nello shader, così il muro resta nitido anche a schermo pieno.
- La foto verticale `kvp` non è usata: sul telefono il muro del video continua verso il basso con la stessa pietra, e la scritta sta lì.
- Una tinta ambra piena sul mare turchese diventava verde acido. Quella usata scalda la sabbia e lascia i pesci verde acqua.
- Gli occhiali sul mare bloccano lo scroll solo sotto il dito (il gesto va in tutte le direzioni); fuori dagli occhiali la pagina scorre.

## Come è fatto

- Motore: `shared/engine/film/` (sequenze di fotogrammi, quadri WebGL2, trascinamento). Niente Three.js.
- Media: Muse Image 2.0 e Muse Video 2.0, elenco e job in `media/MEDIA.md`. Crediti: 19,25.
- Carattere: Ysabeau (SIL OFL), un solo file variabile. La scritta sul muro è lo stesso carattere, consumato dallo shader.
- Senza WebGL restano foto, testi e titoli; gli occhiali sul mare si trascinano lo stesso. Con movimento ridotto niente gesti automatici.
- Da tastiera: frecce sugli occhiali, pulsanti «Mettili su» e «Pulisci tutto», frecce nell'elenco delle montature.

## Checklist

- [x] Regola dei tre secondi: prodotto grande e frase concreta nella prima schermata
- [x] Desktop (16:10, 16:9, 4:3, 21:9), tablet, telefono; mouse, tocco e tastiera
- [x] Movimento ridotto e pagina senza WebGL
- [x] Nessun dato inventato spacciato per vero; `noindex`; modulo di prova
- [ ] Fluidità misurata su una scheda grafica vera (qui il WebGL girava in software)
- [ ] Prova su telefoni veri e Safari
