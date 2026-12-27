# MONTEZUCCHERO, torte su misura

Marchio di fantasia, settore `pastry`. Rifatto da zero nella collezione Vol. 09 (`docs/COLLECTION-VOL9.md`, scheda 15).

## Prompt del committente (testuale, 27/12/2026)

> controlla gli ultimi 20 siti su netlify, cerca di capire se a parte assoumanoidi e humaniide, tutti gli altri se li puoi migliorare drasticamente, sono dei siti basic che mi metto vergogna di fare vedere... dai per favore rifall8 meglio tutto e 20

> secondo me se utilizzi muse, che costa .25 a foto e 10 crediti per 10 secondi di video, con 500 totali se già molto largo

La scheda: «Torte su misura per compleanni, matrimoni e feste.» Gesto «Taglia». Un fondo pieno per ogni torta.

## Concept

Pasticceria allegra: un colore pieno per torta, forme grandi e morbide, glassa che cola su titoli e sezioni.
**Il gesto**: passi la lama sulla torta intera, col mouse o col dito, e la torta si apre dove tagli. I due pezzi si spostano, si vedono
le facce interne, cadono le briciole; quando lasci, i pezzi escono e resta la metà tagliata con i nomi degli strati.

| Sezione | Cosa succede |
|---|---|
| Cima | la torta ai mirtilli e «Torte su misura» dietro i frutti, con le lettere che colano. La lama taglia da sola una volta, finché nessuno prova |
| Torte | limone, pistacchio, cacao, fragola, nozze: a tutto schermo sul proprio colore, tutte da tagliare. Fra una e l'altra la glassa della prossima cola dall'alto e porta il suo fondo |
| Glassa | la glassa a specchio si versa con lo scroll (video) |
| A mano | foto delle mani con la sac à poche; la glassa della scena prima scende sulla foto |
| Laboratorio | il banco dentro un centrino di carta che gira piano con lo scroll |
| La fetta | due tagli e la paletta che estrae la fetta (video, scroll) |
| Quanti siete | il numero di persone decide i diametri; la torta vista dall'alto si divide in fette, si può anche girare a mano |
| Componi | piani, crema, sopra, dentro: la torta cambia sotto una colata e il fondo la segue. Misure, allergeni, «Ordina questa» |
| La scatola | come si trasporta e come si conserva |
| Prima di ordinare | cinque domande in chiaro |
| Ordina | un modulo scritto come una frase, con dentro la torta, le persone e la data già scelte |

## Come è fatto

- **Motore**: `shared/engine/film/` (sequenze di fotogrammi, quadri WebGL2). Niente Three.js. Quattro canvas WebGL, creati quando servono.
- **Il taglio** (`vetro.js`): la foto tagliata sta sotto; quella intera è divisa in due pezzi rigidi con una maschera (`media/*-m.webp`, fatte a mano
  dalle foto). La faccia interna di ogni pezzo è la foto tagliata vista di scorcio. Nessuna dissolvenza: tra intera e tagliata le decorazioni cambiano.
- **La colata**: un solo disegno di gocce, calcolato uguale nello shader e in JavaScript, che ritaglia anche i testi lungo il bordo della glassa.
- **File**: `main.js` regia e gesti, `vetro.js` shader, `dati.js` torte, scelte e conto delle porzioni, `style.css`.
- **Porzioni**: una fetta da dessert copre circa 28 cm² di torta; si scelgono i diametri più piccoli che bastano.
- **Caratteri**: Afacad (SIL OFL) per i testi. «Tondo» per i titoli è una versione modificata di Afacad, ingrossata e arrotondata: stessa licenza, in `fonts/OFL.txt`.
- **Media**: Muse Image 2.0 e Muse Video 2.0, elenco e job in `media/MEDIA.md`. Crediti: 22,5.
- **Senza WebGL** restano foto, testi, tagli con il pulsante e la torta composta. **Con movimento ridotto** niente gesti automatici, le torte si cambiano di netto.
  **Da tastiera** Tab passa da una torta all'altra e Invio la taglia.

## Scheda e materiale: cosa ho deciso

- Le torte da tagliare sono sei. La nuziale chiude la serie ed è l'unica a tre piani.
- `v-fetta` mostra per poco le dita di chi taglia. Sul computer l'inquadratura è più stretta e restano fuori; sul telefono si vede solo il manico, voluto.
- La glassa colata viola scuro del video non è quella lilla della torta ai mirtilli: è trattata come una lavorazione a sé, non come «la stessa torta».
- «Componi» usa le foto con licenza in `media/torte/`. La colata sul bordo dipende dalla crema e a tre piani ci sono solo i fiori: restano le combinazioni credibili.
- Il laboratorio viene prima della fetta: spezza due scene che si muovono con lo scroll.

## Licenze Envato (progetto «Pasticceria Montezucchero», 24/12/2026)

Usate nel sito, in «Componi», «Prima di ordinare» e «Ordina»:

| Dove | Titolo e autore | Pagina | Licenza |
|---|---|---|---|
| Componi, tre piani e fresie | Elegant Three Tier Wedding Cake with White Flowers, africaimages | https://app.envato.com/photos/04c108be-712e-46c2-a43f-16ebcacc18ff | 604b925c-1095-4f1e-b956-e7375eb2b3b4 |
| Componi, due piani con frutta | Delicious two tier cake with chocolate and berries, AntAlexStudio | https://app.envato.com/photos/42dfb389-204e-4d33-ae6e-d713be9b75f8 | 6a3b6703-40fa-4cde-a06c-b1f7799cdbae |
| Componi, un piano con macaron | Delicious Cake Topped with Caramel and Macarons, africaimages | https://app.envato.com/photos/5247695a-f970-4bd4-b725-1f9498144e91 | 754e1856-0394-4c0c-b991-78f0c5adc7d8 |
| Componi, un piano con frutta | Delicious Cake with Fresh Berries and Chocolate Drizzle, StudioPeace | https://app.envato.com/photos/0377ed2f-77f3-4028-90de-2952d0dd4986 | 863318c0-9f6b-41ba-8e23-c93b7e17fa83 |
| Componi, i macaron dei due piani | Colorful Macarons on a White Background, spamas | https://app.envato.com/photos/4c4acc94-d4ef-4164-a800-9d2a651496ed | da8a5b41-6c90-4cf0-9fa2-7fc7013e6c3f |

Scaricate per le versioni precedenti e non più usate:

| Tipo | Titolo e autore | Pagina | Licenza |
|---|---|---|---|
| Foto | Elegant Green Pistachio Cake With Fresh Raspberries On Glass Pedestal, sprmax | https://app.envato.com/photos/3c4f4ea5-cbd5-4838-8769-01251f3cdbc9 | 388a1eac-9f14-4bd4-b3b0-da2d57023481 |
| Foto | Cross-Section Slice of Layered Pistachio and Raspberry Cake, sprmax | https://app.envato.com/photos/c9520355-85b3-414e-8b28-4f38c086980c | 06de2715-36fc-49a0-97e4-f802562a1db3 |
| Foto | Assortment of Colorful Layered Cakes on White Background, AntAlexStudio | https://app.envato.com/photos/57bcfc07-7198-4968-9212-bae3851aaaf1 | 0bf0933b-7d7c-4beb-9e5f-f37e66f493bb |
| Foto | Close Up of Hands Cutting a Wedding Cake at a Celebration, Rawpixel | https://app.envato.com/photos/58e3cbe1-0ab0-45e0-91e7-c6ba8bb5ff23 | 72cbf968-bed5-44c2-bd1c-d2564760a7c7 |
| Foto | Cutting the Cake at a Garden Party, davidpereiras | https://app.envato.com/photos/59644be9-d9c0-41b3-a178-919b7ed20f02 | da1c3107-043a-4bb8-a366-d7ba66d9afe3 |
| Video | Icing a Cake with Cream Frosting in Kitchen, provokatorx3 | https://app.envato.com/stock-video/10f72dbd-377f-4258-9ed0-8f1415024be4 | 108ff35e-73a3-4998-819e-c81d65305fd8 |
| Video | Cake Decoration with Strawberries, Blueberries, and Mint, TYTARENKO | https://app.envato.com/stock-video/03e0d16a-bfee-4bd0-ba2c-522084154c4a | c96f4f4e-50cc-499b-8577-f31700f75304 |
| Video | Chocolate Cake Ganache Decoration Being Applied Smoothly, LENblR | https://app.envato.com/stock-video/9ec29d4f-fcfc-4119-8228-a6c5321b41b9 | 0e5651f4-a9ed-42bc-bdca-0afd4de364fa |

**Ritocchi**: scontorno, bilanciamento del bianco, crema e colata ricolorate; i macaron della torta a due piani sono aggiunti da un'altra foto.

## Dati

Gusti, tempi, allergeni e misure sono esempi da sostituire con quelli del cliente. Prezzi, indirizzo e telefono non ci sono.
Il modulo è una prova e non invia nulla. `noindex`.
Tempi, assaggi e lessico vengono dalle ricerche della prima versione (pagine dei risultati):
https://www.matrimonio.com/torte-nuziali/pasticceria-orlandi--e152388 ·
https://www.matrimonio.com/torte-nuziali/pasticceria-su-misura--e53557 ·
https://www.matrimonio.com/torte-nuziali/cakedesign-me--e421423 ·
https://form.jotform.com/201063506330339

## Checklist

- [x] Regola dei tre secondi: prodotto grande e frase concreta nella prima schermata
- [x] Taglio con mouse, dito e tastiera; demo automatica che smette appena si prova
- [x] Chromium a 1920×1080, 1440×900, 1180×820, 844×390, 820×1180, 390×844
- [x] Movimento ridotto, pagina senza WebGL, rete lenta con salto dal menu
- [x] Nessun errore in console, nessun 404, nessuno scroll orizzontale
- [x] Nessun prezzo, premio o recensione; `noindex`; modulo di prova
- [ ] Prova su telefoni veri e Safari: la fluidità è stata vista solo in Chromium su questa macchina
