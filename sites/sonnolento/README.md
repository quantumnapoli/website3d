# SONNOLENTO: materassi su misura, da premere

> Sito della collezione Vol. 05. Valgono anche `docs/PROMPT-BASE.md`, `docs/BRIEF.md` e `docs/COLLECTION-VOL5.md`.

## Prompt del progetto

Testo del committente per la collezione, riportato com'è:

> «procedi con i prossimi siti ispirati a scrolltide»

> «Allora, fammi 10 siti con la stessa idea, cioè avere comunque una La categoria di riferimento è un marchio inventato in cui poi possiamo trovare dei competitor, cioè delle aziende che fanno questa cosa, e cercare di fare dei video di riferimento.»

## Dati del progetto

- **Brand**: Sonnolento, marchio di fantasia. Nessun prodotto è in vendita.
- **Settore** (`sector`): `home`. **Categoria**: produttore di materassi.
- **Sito ufficiale**: nessuno.
- **Frase della prima schermata**: «Materassi su misura per come dormi: molle, lattice e memory.»
- **Informazioni non presenti di proposito**: prezzi, certificazioni, garanzie, recensioni, promesse sulla salute, indirizzi.

## Concept

- **Idea portante**: il peso. Tutto quello che appoggia affonda e torna su: la ragazza sul letto, la mano nella schiuma, le lettere del nome, le fotografie della cura.
- **Il gesto**: chi visita tiene premuto sul materasso (mouse, dito, oppure pulsante «Tieni premuto» da tastiera). Nel video la mano affonda, sotto la sezione 3D si deforma nello stesso punto; al rilascio l'impronta torna su. Materiale e rigidità cambiano profondità, tempo di ritorno, spiegazione e grafico.
- **Prodotto eroe**: materasso Three.js procedurale (`materasso.js`), in tre versioni, chiuso, aperto a strati e in sezione.
- **Particelle**: pulviscolo leggero nella stanza della prima scena.
- **Palette**: antracite caldo `#1b1816`, lino `#e9e2d6`, crema `#f4efe6`, ambra `#e3a44f`, testo `#26211d`. Prima metà scura, seconda chiara. Niente blu notte, lune o stelle.
- **Font**: Wix Madefor Display 400/500/600 (Google Fonts).
- **Call to action**: sì. «Trova il tuo materasso» in apertura, «Prova un materasso» nella testata, modulo dimostrativo nel finale.

### Comportamento dei tre materiali

Misurato nella pagina simulando 3 secondi di pressione e poi il rilascio. Profondità in unità relative (1 = memory morbido); ritorno = tempo per scendere sotto l'8% dell'affondo.

| Materiale | Morbido | Medio | Rigido | Ritorno |
|---|---|---|---|---|
| Molle | 0,92 | 0,61 | 0,33 | 0,4 s, con un piccolo rimbalzo |
| Lattice | 0,86 | 0,57 | 0,31 | 0,3 s, senza rimbalzo |
| Memory | 1,00 | 0,66 | 0,36 | 2,9 s |

Sono valori scelti per far capire la differenza, non misure di laboratorio.

## Storyboard

| # | Scena | 3D / video | Transizione |
|---|---|---|---|
| 1 | Prima schermata: caduta sospesa a mezz'aria, con campioni di molla, lattice e memory | video scroll-driven + tre oggetti 3D | l'impatto fa sobbalzare titolo e campioni |
| 2 | Sul letto: «Scegli il materiale, la rigidità e la misura» | ultimo tratto del video | cerchio che si apre dal punto d'appoggio |
| 3 | Premi sul materasso | video della mano + sezione 3D che si deforma | la camera sale dalla sezione al materasso intero |
| 4 | Cosa c'è dentro: chiuso, fodera che si apre, strati con etichette | Three.js | gli strati si richiudono |
| 5 | Tre materassi a confronto | render degli strati | |
| 6 | Trova il tuo: posizione, corporatura, caldo o freddo, da solo o in due | mappa degli appoggi a punti (illustrativa) | |
| 7 | La misura al centimetro | disegno SVG in scala, angolo trascinabile | |
| 8 | Cura e durata | fotografie e render che si comprimono | |
| 9 | Sdraiati e provalo, in negozio o a casa | fermo immagine del primo video | |

## Concorrenti

**Nota onesta.** I siti di Emma, Dorelan e Permaflex **non sono stati aperti**: `www.emma-materasso.it`, `www.dorelan.it` e `www.permaflex.it` non erano raggiungibili dalla rete della sessione, e il blocco non è stato aggirato. Quello che segue viene dai **riassunti di ricerche web**, quindi va riletto sulle fonti prima di usarlo altrove. I loro nomi non compaiono nella pagina.

| Azienda | Cosa risulta dalle ricerche | Cosa facciamo noi |
|---|---|---|
| Emma | Schede di Altroconsumo: molle insacchettate con memory, spessore, rigidità dichiarata e misurata, fodera lavabile | La rigidità si prova con il gesto, invece di leggerla in una scala |
| Dorelan | Guida alla scelta: famiglia memory, fodera sfilabile con doppia cerniera, molle indipendenti | La fodera si apre davvero nella scena 3D e mostra gli strati con il loro nome |
| Permaflex | Schede di Altroconsumo e arredamento.it: molle indipendenti, zone differenziate | Si parte da come dormi e si arriva a un materiale e una rigidità, con il motivo |

Fonti trovate: guida Dorelan (`cdn.shopify.com/.../Dorelan_-_Guida_alla_scelta_del_Materasso.pdf`), `dorelan.com/blogs/magazine/hard-or-soft-mattress`, `altroconsumo.it/casa-energia/materassi` (schede Emma Original e Permaflex Dome, consigli sulle molle), `arredamento.it/materasso-matrimoniale`.

## Video, musica e suoni

Tutto da Envato Elements, licenze del 23/12/2026 intestate al progetto. Nessuna generazione con l'AI.

| File | Titolo | Pagina | Licenza |
|---|---|---|---|
| `hero*.mp4` | Young Adult Lying on Bed with Arms Out | https://app.envato.com/stock-video/b2a5762e-1825-45a0-92c4-6753a53341a9 | 801239b7-a11e-48ad-9ef1-b283d229ed09 |
| `mano*.mp4` | Hand Pushing into Soft Memory Foam Mattress | https://app.envato.com/stock-video/743561d0-3009-4955-8755-e44bc32f2da4 | 56e178f6-a787-4bbf-84e5-0d67271c3d8e |
| `music.mp3` | Lullaby, PIANODAYs | https://app.envato.com/music/b7478bda-cb6b-45ea-9b73-a7cb9ccf2e20 | 0146df51-2feb-4ab4-92e0-39a5283a7215 |
| `sfx-tonfo.mp3` | Body Falling Onto Soft Bed Mattress, sounddogs | https://app.envato.com/sound-effects/04382206-57b3-47ab-ba20-0c60ba044f67 | 12b35829-d9e1-4e1c-84b2-e0d858aa44aa |

- `mano.mp4`, `mano-mobile.mp4` e `hero-mobile.mp4` sono stati ricodificati dai file originali, con ogni fotogramma chiave per lo scorrimento. La mano parte da prima, per avere anche la schiuma intatta.
- Il video mostra **vero memory**. Per molle e lattice il ritorno è accelerato, e la pagina lo dice.
- `scripts/check-video.sh` su `mano.mp4`: nessun taglio e nessuna dissolvenza, ma l'esito finale è **«da rigenerare o tagliare»** per i «salti sospetti» tra 0,75 e 4,33 s. Nel foglio dei fotogrammi si vede un'unica ripresa e i salti coincidono con il movimento della mano. Lo script non è stato lanciato su `hero-mobile.mp4` ricodificato.
- `strati-*.webp`, `cura-gira`, `cura-fodera` e `cura-base` sono render del nostro modello 3D; `cura-aria.webp` è un ritaglio del video.

## Checklist

- [x] Video scroll-driven in piano sequenza, senza testo nei fotogrammi
- [x] Scena Three.js con movimento di camera e sezione fissata
- [x] Gesto con mouse, dito e tastiera
- [x] Movimento ridotto e assenza di WebGL: versione ferma con le scene una sotto l'altra
- [x] `scripts/test-sites.mjs --only=sonnolento`: PASS, nessun errore in console, nessun 404
- [x] Peso scaricato visitando la pagina: circa 6,8 MB su desktop e 4,0 MB su mobile
- [x] Schermate controllate: tutta la pagina a 1280×720 e 390×844; prime scene a 1440×900; sola scena degli strati a 1920×1080 e 1024×768
- [ ] 60 FPS: **non misurati** (vedi sotto)

## Stato e note

- **Stato**: pronto per la revisione. Non pubblicato, `noindex`.
- **Non verificato**: fluidità su GPU e telefoni reali (le prove girano con rendering software, molto lento), Safari e Firefox, lettori di schermo, resa dell'audio all'ascolto. Il contrasto delle coppie della palette è stato calcolato (minimo 5,15:1); il testo sopra i video è stato valutato solo a occhio.
- **Autovalutazione**: funzionano bene la prima schermata, la sezione con le molle che si comprimono sotto la mano e gli strati aperti. Punti deboli: il video della mano è un solo filmato di memory, quindi per molle e lattice la differenza la raccontano soprattutto la sezione e il grafico; a 1024 px le etichette degli strati mostrano solo il nome.
