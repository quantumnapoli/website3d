# Bracecalda Stufe

Vendita e installazione di stufe a legna, a pellet, in maiolica e caminetti. Sito n. 25 della Collection Vol. 06. Settore: `home` (casa e riscaldamento).

## Prompt del committente (testuale)

> Il tuo sito è il n. 25: slug `bracecalda`, le stufe (nome completo, scena e gesto di partenza in docs/COLLECTION-VOL6.md; nome da verificare sul web prima di partire). Nessun render finale: la coda è piena. Usa foto e riprese vere Envato (massimo 2 video e 3 foto: fuoco vero, stufa, legna, maiolica) e WebGL per calore, scintille e luce. Scena forte: lo sportello si apre verso chi guarda, si entra nel fuoco e la stanza passa dal freddo (vetro gelato, neve) al caldo con lo scroll. Gesto: aggiungi legna e regoli l'aria (trascina, tocca, tastiera) e la stanza si scalda e il ghiaccio sul vetro si scioglie. Sezioni concrete: stufe a legna, a pellet, in maiolica, caminetti, quale per i tuoi metri quadri (stima dichiarata dimostrativa), sopralluogo e canna fumaria, installazione, pulizia e manutenzione. Nessuna promessa di risparmio o incentivo inventato; norme solo verificate e con la data. Lumecera (candele) e Soffiolento (vetro incandescente) sono in lavorazione: distinguiti da una fiammella e da una bolla arancione. Moderno, colori precisi, niente baita rustica. Caratteri da evitare perché già usati: Livvic, Quicksand.

## Concept

- **Apertura.** Lo schermo è una finestra gelata vista da fuori, con la neve davanti. Il nome è scritto col dito nella brina: dentro le lettere si vede la stanza. Al centro, in una radura del ghiaccio, la stufa vera accesa, grande quasi quanto lo schermo.
- **Gesto.** Si trascina un ceppo nella stufa (oppure lo si tocca, o Invio/Spazio) e si regola l'aria con un cursore. La fiamma cresce, i gradi salgono, la luce della stanza passa da azzurra ad ambra, la brina si ritira e le lettere gocciolano. Il mouse e il dito lasciano una traccia sul vetro. Lo scroll resta libero.
- **Scena forte.** Con lo scroll si attraversa il vetro, la stanza si scalda, lo sportello ruota verso chi guarda, si entra nel focolare e le fiamme si aprono sulla stanza calda.
- **Passaggi.** Ogni tipo di stufa è uno sportello a tutto schermo, incernierato a sinistra, che si apre e scopre il successivo: caminetti, legna, pellet, maiolica.
- **Sezioni.** Quale per i tuoi metri quadri (pianta con mappa del calore, stufa da spostare), sopralluogo e canna fumaria (un tubo dal comignolo al pavimento), installazione e documenti, pulizia (vetro annerito da strofinare), modulo di sopralluogo.
- **Carattere.** M PLUS Rounded 1c (OFL), pesi 500 e 800: terminali tondi, come il segno di un dito sul vetro.
- **Colori.** Ghiaccio `#d9e7ee`, ghisa `#1b1e25`, brace `#c7341a`, fiamma `#ffb531`, pellet `#f3b229`, smalto `#0c5a3c`.
- **Pulsanti e menu.** I pulsanti sono la leva dell'aria con il pomello; le voci del menu sono feritoie che si allungano.

## Come sono fatte le immagini

- **Stanza, stufa, catasta, ceppi**: una sola foto vera. Marchio del produttore cancellato dallo sportello; sportello, stufa e ceppi ritagliati. Script `scripts/v6-render/bracecalda/immagini.py`.
- **Sportello che si apre, focolare, luce, neve, brina che si scioglie**: WebGL2, uno shader proprio in `scena.js`. La brina è calcolata (`brina.py`).
- **Fuoco**: ripresa vera, ripetuta in ciclo con un secondo di raccordo fra la fine e l'inizio della stessa ripresa (`video.sh`).
- **Stufa in maiolica**: fotomontaggio, parete di piastrelle vere più cornice e sportello disegnati e fuoco vero. È dichiarato nel piè di pagina.
- Nessun render, nessuno strumento generativo, nessuna persona.

## Fonti e licenze (Envato, progetto «BRACECALDA STUFE»)

| Contenuto | Autore | Licenza | Pagina |
|---|---|---|---|
| Foto «Wood Burning Stove and Firewood Inside Minimalist Home» | wirestock | f4ad2a8f-d4a2-473a-9460-ddf9006977fb | https://app.envato.com/photos/879f0355-831f-43c7-8a82-2bb6ec1fce93 |
| Video «Fire Burning Brightly in a Metal Stove» | antongerm | 0ce82f90-d2d8-43f5-8c04-0666f123f773 | https://app.envato.com/stock-video/5fb5b425-1e15-401b-8825-11704d68525a |
| Foto «Elegant Green Tiles with Floral Embossed Pattern» | OaklandImages | 5f31b0e5-78c4-4da6-a170-c1c12b1fba17 | https://app.envato.com/photos/c24fd22f-0306-4409-89b5-829cfecdb481 |
| Video «Modern Fireplace with Crackling Fire in Bright Living Space» | Wavebreakmedia | 436a40b8-2216-4063-af7d-1920ef576194 | https://app.envato.com/stock-video/1cdadec2-ea4f-447d-a50f-c2472012137d |
| Foto «Pile of Wood Pellets Against a Gray Background» | FabrikaPhoto | 16179ba4-5299-4967-9e5b-e9cb97e540b5 | https://app.envato.com/photos/5de9b319-ec01-4c6a-ad7f-54d87cfa5f62 |

Musica: nessuna.

## Dati

- **Nome**: cercato sul web il 24/12/2026, nessun negozio di stufe con questo nome fra i risultati. Non è una verifica nel registro dei marchi.
- **Norme, cercate il 24/12/2026**: DM 22 gennaio 2008 n. 37 (dichiarazione di conformità, scarico dei fumi compreso); UNI 10683 edizione 2022 (posa, controllo e manutenzione degli impianti a biocombustibile solido fino a 35 kW); DM 7 novembre 2017 n. 186 (classi da 1 a 5 stelle). Letti nei riassunti dei risultati di ricerca: i testi interi non sono stati aperti. Da ricontrollare con un tecnico prima di pubblicare, insieme alle regole della Regione.
- **Tipici del settore, da confermare**: accensione dall'alto, frequenza di carico, pulizia annuale della canna, consigli su comignolo, presa d'aria e raccordo.
- **Stima dei kW**: esempio dichiarato in pagina. Metri quadri × 2,7 m × 0,022, 0,035 o 0,045 kW al metro cubo secondo l'isolamento, arrotondato al mezzo kW. I coefficienti sono scelti per la dimostrazione, senza fonte.
- **Simulazione**: gradi e tempi del gesto sono di fantasia.
- Nessun prezzo, risparmio o incentivo. Indirizzo, telefono ed email li fornisce il cliente.
- La stufa in foto è un modello reale di un produttore: nel progetto vero va sostituita con i prodotti in vendita.
- Il modulo è dimostrativo e non invia nulla.

## Verifica

- [x] Prima schermata: attività, prodotto e frase concreta
- [x] `scripts/test-sites.mjs --only=bracecalda`: PASS
- [x] 1440×810, 1366×640, 1920×1080, 820×1180, 390×844, 360×640 e telefono coricato 844×390: nessuno scroll orizzontale, nessun errore in console
- [x] Gesto con mouse, tocco e tastiera; lo scroll resta libero
- [x] Pianta, pulizia del vetro e modulo provati con tastiera; pianta anche con mouse e tocco
- [x] Movimento ridotto: pagina completa a immagini fisse. Senza WebGL: resta la fotografia della finestra
- [x] `check-video.sh`: piano sequenza per tutte e due le riprese
- [x] Obiettivi di tocco da 44 px; file scaricati aprendo tutta la pagina: circa 9 MB su desktop, 5 MB su telefono
- [ ] Fluidità su schede video e telefoni veri (qui il WebGL gira solo sul processore)
- [ ] Norme e consigli tecnici riletti da un installatore
- [ ] Dati reali del cliente
