# ASCENSORI SALIDRITTO: tre porte aperte, cinque piani

## Prompt del progetto (testuale)

> Il tuo sito è il n. 23: slug `salidritto`, gli ascensori (nome completo, scena e gesto di partenza in docs/COLLECTION-VOL6.md; nome da verificare sul web prima di partire). Nessun render finale: la coda è piena. Usa foto e riprese vere Envato (massimo 2 video e 3 foto) e WebGL o CSS 3D dove serve. Scena forte: lo scroll è la corsa dell'ascensore, le porte si aprono e a ogni piano c'è un mondo diverso e colorato (casa, condominio, hotel, ospedale, terrazza). Gesto: premi i pulsanti della cabina o tiri la cabina con il dito e l'ascensore ci va davvero, con inerzia e fermata precisa (mouse, dito, tastiera). Sezioni concrete: ascensori per condomini, mini ascensori per la casa, piattaforme e montascale, montacarichi, modernizzazione di impianti vecchi, manutenzione e pronto intervento, sopralluogo, come si svolge il lavoro, preventivo dimostrativo. Norme, tempi e incentivi: solo se verificati e con la data, altrimenti niente. Accessibilità trattata con rispetto: nessun pietismo. Traslochi Scatolone (già online) ha la casa in sezione a stanze colorate: distinguiti nettamente. Il committente detesta tutto ciò che sembra 3D da Blender o illustrazione in rilievo: se un oggetto non sembra vero, usa la foto. Caratteri da evitare perché già usati: Livvic, Quicksand, Rubik, Mona Sans, Poppins.

Riga della collezione (`docs/COLLECTION-VOL6.md`): 23, Ascensori Salidritto, «Ascensori per case», «Il palazzo in sezione, un piano per sezione», «Preme il piano».

## Dati

- **Brand**: di fantasia. **Settore** (`sector`): `home`. **Pubblico**: amministratori, famiglie, alberghi, cliniche.
- **Nome**: ricerca web «Salidritto ascensori» senza omonimi nei risultati letti (non è una verifica al registro marchi).

## Concept

- Non un palazzo in sezione (lo ha già Scatolone): si sta **davanti alle porte**. Tre ascensori d'acciaio veri si aprono su hotel, casa e ospedale; il nome è dipinto sul pavimento e ci si cammina sopra per entrare. Ogni piano: arriva il pianerottolo, si aprono le porte, si entra nel mondo a tutto schermo, si riparte.
- **Gesto**: pulsantiera sempre a portata di mano. Si preme un piano, si trascina la cabina (molla, inerzia, fermata esatta), frecce e numeri da tastiera; si può anche toccare una delle tre porte. Lo scroll resta libero.
- **Sezioni**: montascale (tre impianti che salgono la scala), misure (cabina in pianta secondo il carico), rinnovo (pulsantiera vecchia e nuova a confronto), manutenzione (cabina ferma fra due piani, si preme l'allarme), lavoro (sei porte che si aprono), sopralluogo dimostrativo, porte che si chiudono.
- **Colori**: rosso `#d92b19`, giallo `#ffc21c`, blu `#1d3fd1`, verde mare `#087d75`, rosa `#ff8fb4`, inchiostro `#15181c`.
- **Carattere**: Atkinson Hyperlegible Next (Braille Institute, OFL, in `fonts/`), pesi 500 e 700: nato per chi vede poco.
- **Movimento ridotto**: `prefers-reduced-motion` o `?fermo` danno la pagina completa e ferma, un piano dopo l'altro con foto.

## File

`dati.js` testi e misure, `torre.js` disegno della corsa (canvas 2D con foto e fotogrammi), `pulsantiere.js` confronto vecchia/nuova, `main.js` regia. Preparazione e prove: `scripts/v6-render/salidritto/` (i percorsi negli script sono quelli della cartella di lavoro).

## Licenze Envato (progetto «Ascensori Salidritto», 24/12/2026)

| Tipo | Titolo | Autore | Link | Licenza |
|---|---|---|---|---|
| Foto | Elevator Doors Closed in Minimalist White Setting | High-Fliers | https://app.envato.com/photos/07e3fc39-fd59-406c-8c2c-e414aeb34b20 | 74c415c4-d667-4bd3-b9f1-24fda1dc15b3 |
| Foto | Bright Interior with Red Sofa and Colorful Celebration Balloons | cavanimages | https://app.envato.com/photos/77d3136e-ba7b-42dc-ab12-3919c2403c98 | 77bc90d4-dad9-4d0e-a0ca-dcbb6064fd3e |
| Foto | Hospital Hallway with Waiting Chairs and Exit Sign | mirarahneva | https://app.envato.com/photos/103b2579-4186-4b7a-9895-389f20280163 | 05d647c8-b0bb-49dd-8637-14e9265a2ce2 |
| Video | Aerial View of Modern Residential Building Facade Rising to Cityscape | UltraHDenis_new | https://app.envato.com/stock-video/0706868a-96d3-4cbb-82ca-759ed09a7e5a | 54799d67-ac62-456e-9dc4-726bf02c6aea |
| Video | Brightly Lit Hotel Hallway With Colorful Doors | Grey_Coast_Media | https://app.envato.com/stock-video/9029dd08-df93-48d6-ae2a-7a1e24e6ce57 | 6d52c293-33af-4344-9a6d-064f7cf51356 |

`scripts/check-video.sh`: facciata senza tagli né dissolvenze, hotel in piano sequenza. Nessuna musica, nessun render, nessuna generazione.

## Norme citate: come sono state controllate

Controllo del 24/12/2026 **solo su estratti di ricerca**: i testi ufficiali non si aprivano dalla rete di lavoro. Prima di un uso reale vanno riletti da un tecnico.

- DM 236/1989, cabine minime (110×140, 95×130, 80×120 cm): estratti di parentproject.it, studiomadera.it, idealista.it, biblus.acca.it, disabili.com.
- DPR 162/1999, manutenzione almeno semestrale e verifica periodica biennale: estratti di condominioweb.com, certifico.com, quifinanza.it, ats-brianza.it, normattiva.it.

Nessun incentivo, prezzo, tempo d'intervento o recapito in pagina.

## Limiti

- Provato in Chromium (desktop e telefono simulato); non su telefoni veri né su Safari.
- Le altre misure delle cabine (bici, letto, pallet, auto) sono indicative e dichiarate tali.
- I passi del soccorso descrivono un servizio di esempio.
- Vuole JavaScript: senza, la corsa e i cartelli dei piani non compaiono.
