# NEROFUMO, macchina fotografica a pellicola

Marchio di fantasia. Rifatto da zero nella collezione Vol. 09 (`docs/COLLECTION-VOL9.md`, scheda 2).

## Prompt del committente (testuale, 27/12/2026)

> controlla gli ultimi 20 siti su netlify, cerca di capire se a parte assoumanoidi e humaniide, tutti gli altri se li puoi migliorare drasticamente, sono dei siti basic che mi metto vergogna di fare vedere... dai per favore rifall8 meglio tutto e 20

## Concept

Una macchina a pellicola per chi fotografa di notte. La pagina segue la luce: esce dal fumo, attraversa i vetri, passa dal diaframma,
trova la strada, finisce in una bacinella rossa e poi sul provino. Tre colori: nero, il rosso della camera oscura, l'argento della carta.
**Il gesto, «Scatta»**: si inquadra una via vera di notte, si girano due anelli, si preme. La stampa che affiora è quella: stessa
inquadratura, stesso fuoco, stessa scia, stessa luce. Poi prende posto nel provino.

| Sezione | Cosa succede |
|---|---|
| Cima | il fumo si dirada (video a fotogrammi), poi resta vivo e si sposta col mouse o col dito |
| Vetri | si entra nella lente attraverso la ghiera accesa, la ripresa arretra e un raggio rosso accende i pezzi uno dopo l'altro |
| Diaframma | aperto, chiuso, e quando si riapre nel foro c'è la strada |
| Scatta | mirino che segue mouse, dito o frecce; diaframma e tempo cambiano la foto; suono dell'otturatore; stampa nella bacinella, l'acqua si muove |
| Provino | sei pose nostre, gli scatti del visitatore prendono il loro posto; matita rossa, lentino, carta neutra o calda, stampa da salvare |
| Notti | sei foto in bianco e nero che scorrono di lato e si espongono entrando |
| Comandi | la macchina al buio dall'alto: una luce va dove andrebbero le dita |
| Rullino, Domande, Avviso | quattro mosse per caricarlo, cinque risposte, modulo di prova |

## Come è fatto

- Motore: `shared/engine/film/` (sequenze di fotogrammi, quadri WebGL2). Due soli canvas WebGL.
- `viaggio.js`: la ripresa unica dalla cima alla strada. `mirino.js`: mirino, ghiere, scatto e bacinella. `provino.js`: pose, lentino,
  viraggio, JPEG. `suoni.js`: otturatore, leva, ghiere e gocce in WebAudio, solo dopo un gesto, con pulsante per spegnerli.
- La foto: quattro riprese vere della stessa strada (nitida, mossa, aperta, aperta e mossa). Fra un estremo e l'altro lo sfocato è un disco
  di 30 campioni che risparmia la donna; luminosità e grana seguono la differenza fra i due anelli. La stampa esce dallo stesso shader.
- Media: Muse Image 2.0 e Muse Video 2.0, elenco e job in `media/MEDIA.md`. Crediti: 18,50. Nessuna generazione aggiunta nello sviluppo.
- Carattere: Schibsted Grotesk variabile (SIL OFL), ospitato in `fonts/`.
- Senza WebGL e senza JavaScript la pagina usa `fermo.css`: scene come foto a tutto schermo. Senza WebGL si scatta lo stesso, con i pixel.

## Dove scheda e materiale non andavano d'accordo

- Niente sezioni numerate come fotogrammi: il committente non vuole numeri di sezione. La pellicola sta nel provino.
- I valori f/ e i tempi sono la normale scala fotografica e servono a simulare l'esposizione. Non sono caratteristiche dichiarate.
- Il provino non parte vuoto: le prime sei pose sono nostre, stampate dallo stesso mirino, e la pagina lo dice.
- La foto verticale della copertina (`kvp`) serve solo da riserva: sul telefono vince la ripresa col fumo, che parte dalla macchina intera.
- Dalla borsa di `strada-aperta-mossa` ho tolto una scritta finta.

## Checklist

- [x] Regola dei tre secondi: prodotto grande e frase concreta nella prima schermata
- [x] Desktop, tablet, telefono; mouse, tocco e tastiera (provati in Chromium)
- [x] Movimento ridotto, pagina senza WebGL e senza JavaScript
- [x] Nessun dato inventato spacciato per vero; `noindex`; modulo di prova
- [ ] Fluidità misurata su una scheda grafica vera: qui il WebGL gira in software
- [ ] Ascolto dei suoni: sintetizzati e senza errori, mai sentiti da una persona
- [ ] Prova su telefoni veri e Safari
