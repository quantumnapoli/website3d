# KENON · THE TIME MACHINE — Creative brief

![moodboard](moodboard.jpg)

## Idea
Lo scroll è una macchina del tempo. Un quadrante d'ottone accompagna tutta la visita (fisso a sinistra su desktop,
barra temporale orizzontale su mobile): le sue lancette girano con lo scroll e i suoi indici sono i capitoli del sito.
Il viaggio parte da un orologio che emerge dal buio, entra in un bar napoletano di fine Ottocento (ricostruito), vede
le immagini passare dalla seppia al colore e atterra sul caffè che Kenon produce oggi. Alla fine l'orologio torna e si
riavvolge: un cerchio che si chiude.

**Verità prima dell'effetto.** Il 1892 è verificato sul sito ufficiale (pagina Azienda, title, H1, EN) e il brand
pubblica una vera fotografia d'archivio del Bar Vinicolo: è l'unico "documento" d'epoca e viene mostrato come tale, con
la sua didascalia originale. Tutto il resto del passato è dichiarato come **ricostruzione CGI**. La cronologia usa solo
date pubblicate da Kenon (1892, fine anni '50, anni '60, 1968, 2014, 2026) più un capitolo **senza anno** (Arzano,
"molti decenni dopo"), perché il sito non ne indica la data.

## Tono
Heritage cinematografico ed editoriale, elegante e misurato: carta, inchiostro, ottone, vetro antico. Il passato è in
bicromia seppia su carta; il presente è lacca nera con l'oro e il rosso del packaging Kenon (la "K"). Il colore arriva
progressivamente, come una stampa che si sviluppa.

## Pubblico e obiettivo commerciale
Kenon è un torrefattore "da bar" (oltre 3.500 locali, assente dalla GDO). Il percorso commerciale primario è B2B:
"Diventa partner Kenon" (form ufficiale), email e telefono, formazione ai baristi, fiere. La Linea Casa è presentata
come catalogo, senza inventare uno shop che non esiste (la pagina /negozio/ legacy ha prezzi €0,00 e non è linkata).

## Momenti cinematici (scroll-driven)
1. **Prologo** — sequenza CGI di 15 s (3 clip MAGI-2 concatenate) pinnata e scrubbata: 6 beat, didascalie, anno
   gigante in contorno, timecode/HUD; chiusura con *iris-out* da cinema muto sul prodotto attuale.
2. **Cronologia** — timeline orizzontale pinnata: ogni "stampa" passa dalla seppia al colore quando attraversa il
   centro (fino al grado di colore della sua epoca), lo sfondo passa da carta a notte, una rotaia d'ottone avanza.
3. **Dal passato al presente** — quadrante pinnato: una lancetta d'oro spazza 360° e con una maschera a settore
   circolare sostituisce la foto d'archivio 1892 con i packshot ufficiali (Karamell, Linea Bar oro e rossa).
4. **Famiglia** — la foto ufficiale della famiglia vira da seppia a colore con una tendina verticale e un filo d'oro.
5. **Metodo** — un quadrante con 4 quarti: la lancetta indica il tempo del metodo (1–4) che si sta leggendo.
6. **Epilogo** — l'orologio del prologo ritorna (seconda sequenza di fotogrammi) e si riavvolge fino al buio.

## Riferimenti
- Ufficiali: archivio Bar Vinicolo, servizio fotografico 2026, packshot delle linee Bar/Casa, visual Origini 2026.
- Generati (Higgsfield): keyframe K0–K3 (16:9 e 9:16), 2 ricostruzioni d'epoca (anni '60, 1968). Vedi STORYBOARD.md.
- Ispirazione di linguaggio (non copiata): titoli di testa del cinema muto (iris), stampa fotografica in camera oscura,
  orologeria.

## Cosa il sito NON afferma
Nessuna piantagione, fornitore, certificazione o premio oltre a quelli pubblicati; nessun impianto CGI presentato come
reale; nessuna data inventata; le generazioni sono "cinque" come dice oggi il sito, senza attribuirle a persone.

## Loading e ingresso
**Idea — «il quadrante che riavvolge».** Il loading è il concept del sito in miniatura: il tempo che torna indietro. Al centro un
quadrante d'epoca con la stessa geometria di quello fisso a sinistra (orlo, 60 tacche, i nove punti-capitolo, lancetta oraria
d'oro e dei minuti crema). Mentre il caricamento avanza davvero (font, poster, primi fotogrammi della sequenza) le lancette girano
**all'indietro** e un contatore a rulli (contachilometri meccanico, Bodoni) scende da **2026 a 1892**. Lo sfondo passa dal grigio
freddo al **sepia caldo** (alone di lampada), l'orlo del quadrante si colora d'oro in senso antiorario, i punti-capitolo si
accendono dall'epilogo al prologo, in basso una barra come il timecode della hero. Frase: «Riavvolgo il tempo · Napoli, 1892».
- **Cifre.** 1892 è verificato (sito ufficiale, pagina Azienda); 2026 è l'anno corrente e l'ultima data della cronologia pubblicata da
  Kenon. Gli anni tra i due sono **solo scorrimento ritmico dei rulli**, non date storiche (scelta di regia dichiarata, qui e in QA).
- **Tempi.** `min` 1700 ms dall'inizio della navigazione; il valore mostrato non scende più veloce di ~1,1 s (con rete lenta e JS
  che arriva tutto insieme il rullo non scatta). Uscita ~1,6 s. Loading `done` a ~3,3 s con rete veloce (misurato), massimo 7 s
  reali + uscita con rete molto lenta.
- **Perché è di Kenon.** Quadrante, ottone, seppia→colore, 2026→1892 e cerchio che si chiude sono il racconto del sito (prologo
  e epilogo: l'orologio che torna e si riavvolge). Nessun elemento è generico: la barra è il timecode della hero, il quadrante è
  quello della colonna del tempo.

**Uscita — iride circolare.** Quando il progresso arriva a 1 (e il rullo è a 1892): un cerchio a **bordo netto**, con un anello d'oro
sul filo, si apre dal centro del quadrante (maschera radiale, `power3.inOut`, 1,15 s) e scopre la hero; in contemporanea il
quadrante del loading **scivola** (solo transform) nella colonna del tempo a sinistra, dove atterra sopra quello vero (identico),
che subentra e «prende vita» (lancette che scattano in posizione con un elastico, perno e orlo che si accendono, scheda del capitolo).
Su mobile, dove il quadrante non c'è, il quadrante del loading si dissolve ingrandendosi mentre l'iride lo supera e la barra
temporale si apre dal centro. `pre.reveal()` parte a 0,55 s dell'uscita (iride già aperta), `release()` a fine timeline. Echo
dell'iris-out a fine prologo (stesso cerchio, direzione opposta).

**Ingresso nella hero** (`onReveal`, 1,9–2,2 s): la scena si **assesta** (push-in 1,1 → 1) e passa dalla **seppia al colore**
(`filter` sepia/brightness → nessuno, ripulito a fine); il titolo «Il tempo di un caffè, dal 1892.» si **compone dal centro verso
l'esterno** (SplitText per caratteri, come l'iride si apre) con colore che va dalla seppia al crema/oro; il logo si sviluppa a
**tendina verticale**; il sottotitolo si apre dal centro (clip-path); poi «Scorri nel tempo», HUD e nota CGI. La testata scende
con i suoi elementi in sequenza. Reduced motion: solo dissolvenza dell'overlay (0,4 s), nessuno stato iniziale impostato.
**Solo transform, opacity, clip-path, mask e filter** (nessuna proprietà di layout): CLS misurato ≤ 0,01.
