# TINTAUNITA, sneaker di tela di un colore solo

Marchio di fantasia. Rifatto da zero nella collezione Vol. 09 (`docs/COLLECTION-VOL9.md`, scheda 12). Settore: `shoes`.

## Prompt del committente (testuale, 27/12/2026)

> controlla gli ultimi 20 siti su netlify, cerca di capire se a parte assoumanoidi e humaniide, tutti gli altri se li puoi migliorare drasticamente, sono dei siti basic che mi metto vergogna di fare vedere... dai per favore rifall8 meglio tutto e 20

## Concept

La pagina è di un colore solo: scarpa, fondo, testi, campo del modulo, barra del browser. Il colore lo decide chi guarda.
**Il gesto**: in basso ci sono sempre dieci campi di colore. Ne tocchi uno e la vernice esce da lì, sale, copre lo schermo e quando scende, colando, la pagina ha un'altra tinta. Il campo scelto sparisce: è diventato la pagina.

| Sezione | Cosa succede |
|---|---|
| Cima | la scarpa emerge dalla tinta e la polvere scoppia; scorrendo gira. Dopo ogni bagno lo scoppio riparte nella tinta nuova |
| Il bagno | una scarpa bianca appesa a un filo: la trascini giù nella vasca ed esce tinta. Se nessuno la tocca lo fa da sola una volta |
| I pezzi | la scarpa si smonta con lo scroll in cinque pezzi, ognuno con nome e una riga |
| La tela | il colore sale nella trama bianca seguendo i fili; dove tocchi cade una goccia |
| I lacci | la foto da vicino, con un avvicinamento lento |
| Il passo | prima è tinta solo la scarpa, poi il colore sale anche nei pantaloni bianchi |
| Le tinte | dieci scarpe in uno scaffale che prende la tinta della pagina: anche da qui parte il bagno |
| Il numero | dodici numeri grandi, la suola si allunga e si accorcia |
| Il lavaggio, le domande | testi brevi e veri |
| Il tuo paio | tinta e numero sono già quelli scelti; il modulo è una prova e lo dice |

Fra una scena e l'altra l'oggetto affonda nella tinta e ne riemerge un altro.

### Scelte diverse dalla scheda

- **`ricolora` del motore non è usata.** Sulle tinte scure schiariva troppo le ombre. In `mondo.js` c'è `tingi`: tre punti di colore per tinta (ombra, base, luce) in OKLab, e il bianco resta bianco.
- **Le foto avevano fondi con sfumature diverse.** Sono state spianate su un rosa esatto (`#f77ba5`), video compresi: così il fondo della foto e quello della pagina sono lo stesso colore in tutte le dieci tinte.
- **Lo scaffale** è ritagliato: il mobile è trasparente, le celle sono riportate sulle tinte esatte del sito.

## Come è fatto

- `index.html`, `style.css`: pagina e impaginazione (telefono e tablet verticale hanno la loro).
- `tinte.js`: le dieci tinte, con il contrasto del testo calcolato e scritto accanto (da 5,1:1 a 9,5:1).
- `mondo.js`: lo shader del canvas fisso dietro alla pagina, una scena alla volta.
- `bagno.js`: la vernice. Una fila di 96 colonne d'acqua simulate davvero, più schizzi e gocce; lo shader dà spessore e lucido.
- `main.js`: regia delle scene, gesti, tastiera, modulo.
- Due canvas in tutto, motore `shared/engine/film/`, niente Three.js.
- Media: Muse Image 2.0 e Muse Video 2.0, elenco, job e lavorazioni in `media/MEDIA.md`.
- Carattere: Wix Madefor Display variabile (SIL OFL).
- Senza WebGL restano le foto, tinte con il CSS, e il cambio è immediato. Con movimento ridotto niente bagno animato né gesti automatici.

## Verifiche

- [x] 1440×900, 1366×640, 390×844, 844×390, 820×1180, movimento ridotto, senza WebGL: nessun errore di console, nessun 404, nessuno scroll orizzontale
- [x] Scatti a metà di ogni ingresso, desktop e telefono: nessun rettangolo nero (le superfici sopra il canvas stanno a opacità 0,999)
- [x] Rete lenta (1,6 Mbit/s): la prima scena arriva in circa 7 secondi; saltando a una sezione, la sua foto passa davanti ai fotogrammi dei video
- [x] Tastiera: frecce sulla barra delle tinte e sui numeri, Invio, Esc sul menu, ordine dei fuochi
- [x] Tinte: tutte e dieci viste almeno in una scena; tutta la pagina guardata in rosa, blu, giallo, nero, viola e, sul telefono, rosa, verde e rosso
- [ ] Fluidità: le prove girano con il WebGL in software, va guardata su un computer e un telefono veri
- [ ] Safari: non provato
