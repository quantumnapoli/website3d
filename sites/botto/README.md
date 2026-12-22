# BOTTO — Fuochi d'artificio

> Collezione Vol. 04. Valgono anche `docs/COLLECTION-VOL4.md`, `docs/PROMPT-BASE.md` e `docs/BRIEF.md`.

## Prompt del progetto

Vale il prompt della collezione, riportato testuale in `docs/COLLECTION-VOL4.md`, più l'idea approvata dal committente:

> Tocchi il cielo e parte un fuoco. Le scintille disegnano forme e parole e si riflettono sul mare. Nel finale componi il tuo spettacolo.

Nome: nessuna azienda pirotecnica omonima trovata nella ricerca web del 22/12/2026.

## Dati del progetto

- **Brand**: BOTTO (di fantasia)
- **Settore**: events (spettacoli pirotecnici)
- **Informazioni verificate**: nessuna, il brand non esiste. Niente premi, clienti, indirizzi o numeri spacciati per veri.

## Concept

- **Idea portante**: il cielo è vuoto finché non lo tocchi.
- **Luce e colore**: notte indaco vera (foto `golfo.webp`), riga arancio all'orizzonte. Il colore lo portano solo i fuochi: rosso stronzio, verde bario, oro, bianco magnesio, blu rame. L'interfaccia è minuscola e chiara, stile bolletta di spedizione o manifesto di festa di paese, non neon.
- **Scena 1 (hero)**: golfo a tutto schermo, cielo vuoto, una frase: «Tocca il cielo». Ogni tocco lancia un colpo dal mare nel punto esatto, con scia, pausa di silenzio, scoppio, gravità, resistenza dell'aria, sfrigolio, brace che cade e si spegne nell'acqua. Il titolo BOTTO è scritto dalle scintille del primo colpo.
- **Riflesso sul mare (il momento wow)**: ogni fuoco illumina il cielo, la costa e il fumo e si specchia nell'acqua increspata, con le strisce verticali spezzate dalle onde. Il fumo resta e prende il colore del colpo dopo.
- **Tipi di colpo**, ciascuno con comportamento proprio: peonia, salice piangente, palma, crossette, anelli, cascata, girandola. Una sezione pinnata li presenta uno per volta con lo scroll: nome, durata in secondi disegnata come partitura, comportamento.
- **Forme e parole**: il visitatore scrive fino a 10 lettere e il cielo le scrive in fuoco.
- **Artigianato**: `mani.webp`, tono sobrio; niente istruzioni, composizioni chimiche o dettagli costruttivi.
- **Finale, la regia**: una partitura a griglia (tempo × tipo) in cui si posano i colpi e si preme «Accendi»: parte lo spettacolo composto, chiuso da un gran finale; davanti, le sagome di `pubblico.webp`. La partitura si salva nell'hash dell'URL.
- **Chi scorre e basta** vede partire i colpi con lo scroll.
- **Particelle** calcolate sulla GPU nel vertex shader (posizione analitica in funzione del tempo), nessun aggiornamento per particella dalla CPU. Lampeggi: niente flash a schermo intero, luminosità graduale; `prefers-reduced-motion` = colpi lenti e radi.

## Materiali in `media/`

- `golfo.webp`: panorama 21:9, orizzonte circa a 3/4 dell'altezza, cielo vuoto
- `mani.webp`, `pubblico.webp`: foto 4:5. Generate con Higgsfield

## Musica ed effetti (Envato Elements, licenza intestata al progetto BOTTO)

| file | titolo | autore | Envato | ID licenza |
|---|---|---|---|---|
| `music.mp3` (loop 200,63 s) | Wonder | OhmLab | [scheda](https://app.envato.com/music/74050260-88d5-4f49-9df7-02a9c33f550e) | `7ef8dbd3-a25e-4b21-b972-3934eef9ae7d` |
| `sfx-lancio.mp3` (salita e scoppio, 4,5 s) | Single Firework Launch and Explosion | Sound-Ideas | [scheda](https://app.envato.com/sound-effects/390aa80e-e4cf-49f2-9a2d-2a59d91badb8) | `0ae47e8a-2ffe-42ba-a5a7-bf76fb490cd7` |
| `sfx-scoppio.mp3` | Single Firework Explosion Bang | AetherFX | [scheda](https://app.envato.com/sound-effects/a5eb4c86-997a-420f-b2b4-a13c6a109fbf) | `5369ede8-8917-48ae-b917-3a32b20a516a` |

## Storyboard

| Scena | Cosa succede | Chi scorre e basta |
|---|---|---|
| **Miccia** (loader) | Una scintilla brucia lungo la linea dell'orizzonte con l'avanzamento reale; a fine corsa il buio si apre in due e la linea diventa l'orizzonte del golfo. | uguale |
| **1. Cielo** | «Tocca il cielo». Il primo tocco lancia un colpo che sale dal mare, scoppia nel punto toccato e scrive BOTTO; le lettere bruciano 3 s, gocciolano e cadono. Ogni tocco successivo è un tipo diverso (la mira accanto al mouse dice quale). Col mouse premuto si dipinge una fila di colpi. | i colpi partono a soglie di scroll |
| **2. Sette colpi** (pinnata) | Lo scroll è il tempo: scendi e il fuoco avanza, risali e torna indietro, ti fermi e resta sospeso in 3D (il mouse ci gira intorno). Nella peonia la camera entra dentro la sfera. Per ogni tipo nome, comportamento e durata disegnata: la curva è la luce vera del colpo, tutte sulla stessa scala. | è la scena stessa |
| **3. Mani** | Il cerchio si apre dal posto della girandola e scopre la sfera di carta. Il 3D si ferma. | uguale |
| **4. Scritta** | Fino a 10 lettere, oppure cuore, stella, luna, pesce. | parte EVVIVA, poi un cuore |
| **5. Partitura** | Foglio di carta, 7 tipi per 12 secondi. Ogni segno posato fa scoppiare un assaggio sopra il foglio. Si salva nell'hash (`#p=` + 21 cifre esadecimali). | partitura già compilata |
| **6. Platea** | La camera arretra in spiaggia dietro al pubblico, in controluce: parte lo spettacolo composto e il gran finale (ventaglio di palme, crescendo, tre salici d'oro sopra la cascata). Poi buio, «Rifallo» o «Cambia la partitura». | lo spettacolo parte da solo arrivando |

Con lo scroll la sera diventa notte: la riga arancio si abbassa, le finestre restano accese, escono le stelle.

## Scelte tecniche

- `shader.js`: posizione di ogni scintilla come funzione analitica del tempo (resistenza dell'aria, gravità, variazione per scintilla).
  Ogni scia è un nastro campionato lungo la traiettoria con luce che decade dietro la testa: non dipende dai fps e si può riavvolgere,
  ed è ciò che permette lo scrub avanti e indietro. Le brace sono punti rilasciati lungo la scia, con sfarfallio.
- `fuochi.js`: pool fisso (28 colpi, 14 su mobile, più 2 scritte e 1 guidato dallo scroll), fumo che resta e prende la luce di fino a 8 colpi,
  bloom in half float a 6 livelli, composizione unica con cielo, costa, mare. L'esposizione scende quando il cielo si riempie.
- Mare: riflesso del cielo reale intorno all'orizzonte, allungato in verticale e spezzato da tre strati di onde in prospettiva.
- Costa: profilo del vulcano misurato sulla foto (nel codice), così i colpi illuminano cresta e pendii. L'altezza dell'orizzonte si muove con lo spostamento d'obiettivo.
- `media/platea.webp`: ritaglio con trasparenza ricavato da `pubblico.webp` (nessuna nuova generazione). `pubblico.webp` non è caricata dalla pagina.
- `lettere.js`: alfabeto a tratto unico in tracciati SVG, campionato a passo costante. Su schermi stretti due parole vanno su due righe.
- `suono.js`: i due file decodificati una volta, massimo 6 voci, ritardo, volume e taglio secondo la distanza; solo se `w3dAudio.on`.
- Tocco: parte solo se il dito si alza entro 450 ms, entro 12 px e senza scroll (tempi misurati sull'evento, non sul thread). Chi tocca durante il caricamento vede partire il colpo appena si apre il cielo. `touch-action: pan-y`, lo scroll non è mai bloccato.
- Fluidità: DPR massimo 1,5 (1,25 mobile), un terzo delle scintille su mobile, 4 livelli di qualità adattiva, render fermo quando la foto copre tutto, 30 fps a cielo vuoto.
- Lampeggi: luce di ogni colpo in salita graduale (0,13-0,7 s), nessun flash a tutto schermo. `prefers-reduced-motion`: tempo a 0,6, due soli lanci automatici, finale diradato.
- Prove: `?clock=manual` ferma l'orologio, `__botto.passo(secondi)` lo fa avanzare.
- Deroghe: nessun video (Vol. 04). CTA: nessuna verso l'esterno, il marchio non esiste; l'azione è «Accendi».

## Checklist

- [x] Hero a tutto schermo, wordmark scritto dai fuochi, effetto entro 2 s dal tocco
- [x] 3D come narrazione, camera che viaggia, luci dinamiche, particelle, morphing (scoppio in lettere e forme), sezione pinnata in scrub
- [x] Transizioni: orizzonte che si apre, cerchio sulla sfera di carta, arretramento in platea
- [x] Desktop 1280x720 e 1440x900, mobile 390x844 con partitura verticale
- [x] Tocco, scorrimento, pressione lunga, tastiera (Lancia, frecce nella griglia), parola personalizzata, hash, spettacolo completo: provati con Playwright
- [x] `prefers-reduced-motion` e pagina senza WebGL
- [x] Zero errori in console, zero 404, nessuno scroll orizzontale
- [x] Testi italiani, `noindex`, brand di fantasia dichiarato, nessuna istruzione sui fuochi
- [x] `media/thumb.jpg` dal sito vero (interfaccia nascosta per la foto)

## Autovalutazione

Impatto visivo 9,5 · originalità 9 · fedeltà al concept 9,5 · animazioni 9,5 · qualità media 9 · storytelling 9 · mobile 9 · complessivo 9.
Fluidità e prestazioni: **senza voto**, non misurabili qui (vedi sotto).

Non verificato:
- i 60 fps su GPU vera e su telefoni reali: la macchina di prova ha solo rendering software. Misurato solo il costo sulla CPU (circa 0,04 ms per fotogramma con 24 colpi in aria);
- Safari e iOS (half float, barra del browser, tastiera virtuale); lo scroll con le dita è stato simulato, non provato su un telefono;
- l'ascolto: è verificato che l'audio si accende al primo tocco, e che gli effetti partono (massimo 6 voci), non il bilanciamento tra musica e botti;
- lettori di schermo.
