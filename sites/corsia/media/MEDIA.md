# corsia · foto e video

Ogni foto ha due misure: `nome.webp` (lato lungo 2200) e `nome-p.webp` (1200, telefono). I video sono fotogrammi in `nome/g/NNN.webp` (1280×720) e `nome/p/NNN.webp`, con `dati.json`.
Le coordinate sono in percentuale della foto (x da sinistra, y dall'alto).

**La striscia.** I cinque ambienti hanno la riga fra parete e pavimento alla stessa quota: **78,7% dell'altezza** (misurata e corretta foto per foto; nel vicolo il bordo dei ciottoli è irregolare, vale come media). Vanno messi in fila alla stessa altezza; le larghezze sono diverse e non vanno forzate. Ordine: casa, vicolo, binario, aeroporto, albergo.
Il trolley (`lato.webp`) si appoggia con il bordo basso al **90%** e alto circa il **43%** della striscia: provato, sta in scala in tutti e cinque.

| file | cosa mostra | job_id | allineato a | note per chi impagina |
|---|---|---|---|---|
| `kv.webp` | trolley giallo di tre quarti su giallo | f9c87dea-4927-4a2c-a3aa-a9eca79d0eee |  | trolley da x 48 a 79, ombra fino a 92; vuoto a sinistra (x 0-45). Fondo da `#F6B601` a `#E4A200` |
| `kvp.webp` | lo stesso, verticale | 1d128d28-d27c-4626-bd77-03f755b0847b |  | trolley da y 38 a 93; vuoto sopra (y 0-35), fondo `#F3B001` in alto, `#FEC800` in basso a sinistra |
| `lato.webp` | trolley di profilo, scontornato (440×1428) | c4055fa8-85aa-4a4e-b532-7ed7a2cf516d |  | trasparente, ritagliato al vivo: il bordo basso è il punto in cui le ruote toccano terra. C'è anche `lato-p.webp` (222×720) |
| `lato-largo.webp` | faccia larga, scontornata (819×1419) | 9e40d90e-5bd4-40c0-a395-725c8b3e2057 |  | in più rispetto alla scheda; `lato-largo-p.webp` 416×720 |
| `casa.webp` | ingresso di casa (2834×1200) | d72c3dbd-a312-4bdc-ad79-ae672d6da323 | striscia | porta aperta a destra. Telefono: `casa-p.webp` alta 720 |
| `vicolo.webp` | vicolo di ciottoli (2800×1200) | 1aca49b1-273a-42e0-9c24-4c4ee2549e8c | striscia | gerani, bici, gatto sul gradino. Telefono: `vicolo-p.webp` alta 720 |
| `binario.webp` | stazione con treno fermo (2804×1200) | 50e43625-08c7-4682-a934-f0c0b5221f92 | striscia | orologio senza cifre a x 65. Telefono: `binario-p.webp` alta 720 |
| `aeroporto.webp` | sala d'attesa con aereo (3095×1200) | 9c00627f-97a5-436a-90a5-b2ccb47a6b1b | striscia | uomo che dorme a sinistra; pianta a destra. Telefono: `aeroporto-p.webp` alta 720 |
| `albergo.webp` | corridoio d'albergo di notte (2838×1200) | 8e5d8468-30bd-4d41-be76-0a6022a059b1 | striscia | tre porte, due lampade; scuro. Telefono: `albergo-p.webp` alta 720 |
| `aperta.webp` | valigia aperta e vuota, dall'alto | 07b1d926-2706-40ac-a095-f31b51b4c9c6 |  | guscio da x 13 a 86, y 8 a 92; interno sinistro x 14,5-47,8, interno destro x 52,5-85,5. Fondo da `#FFCA11` a `#ECAB01` |
| `piena.webp` | la stessa, piena | 9a35008a-475e-4dc0-a796-c1b9551f0e88 | aperta | primo fotogramma di `v-chiude` |
| `chiusa.webp` | la stessa, chiusa, sulla metà sinistra | a254eae4-7bb4-484e-84ff-ef66ebbe65aa | aperta (metà sinistra) | ultimo fotogramma di `v-chiude`; vuoto a destra (x 55-100) |
| `ruote.webp` | ruota doppia, macro | 2c097072-7f4c-4c89-aa90-3bab3eddeb92 |  | soggetto a destra (x 56-100); vuoto a sinistra |
| `maniglia.webp` | mano che impugna la maniglia, macro | ce3517e4-0e83-4c65-91dd-7dbd870d7f0f |  | soggetto da x 45 a 100; vuoto a sinistra |
| `cappelliera.webp` | trolley nella cappelliera di un aereo | c07b25e6-038e-45ec-a94f-0050e0b960d1 |  | trolley al centro, da x 34 a 71 |
| `v-giro/` | 120 fotogrammi: un giro completo | ca36b6ff-5fd1-4db7-a945-096a44f5ea97 |  | **circa 3 gradi a fotogramma** (il video originale accelerava e frenava: l'ho ricampionato a velocità costante su sei pose note): dopo il 119 si torna allo 0, si trascina in tondo senza salto. Di fronte circa al 10, di fianco al 40, dietro al 70, altro fianco al 100. Trolley centrato a x 50 (in `kv` è più a destra) |
| `v-chiude/` | 72 fotogrammi: la metà destra si alza e si chiude | 168c3aff-dcf3-4f94-b2fe-ced45fc4b980 | piena (000), chiusa (071) | solo 72, quelli in cui si muove |
| `oggetti.json` | misure, scala e posto dei ventiquattro oggetti |  |  | vedi sotto |
| `thumb.jpg` | anteprima 900×1125 da kvp |  |  |  |

## I ventiquattro oggetti
Un file per oggetto, fondo trasparente, ritagliati al vivo. Le ombre non ci sono: aggiungile in CSS (luce dall'alto a sinistra, ombra in basso a destra). La colonna in centimetri dà la scala vera fra gli oggetti. La colonna in percentuale è quella che ho provato sulla foto `aperta`: i vestiti sono un po' ridotti, così **ci stanno tutti e ventiquattro** e la valigia sembra piena, non stipata. Gli stessi numeri sono in `oggetti.json`.
Job: da `camicia` a `pigiama` `e89d9ecf-dab4-488d-9c59-b4cc407d85ff`, da `occhiali` a `taccuino` `524b133e-86e3-437f-aa2c-670af5e5241b`.

| file | pixel | misura vera (cm) | larghezza nella foto `aperta` (%) | posto provato: centro x, y (%), rotazione |
|---|---|---|---|---|
| `ogg-camicia.webp` | 388×418 | 26 × 28.0 | 14 | 39.6, 56, 0° |
| `ogg-maglione.webp` | 426×431 | 29 × 29.3 | 15.2 | 22.2, 54, 0° |
| `ogg-jeans.webp` | 361×450 | 24 × 29.9 | 12.6 | 21.2, 27, 0° |
| `ogg-maglietta.webp` | 363×417 | 25 × 28.7 | 13.2 | 39.6, 79, 0° |
| `ogg-scarpe.webp` | 310×389 | 21 × 26.4 | 10.6 | 77.6, 27, 0° |
| `ogg-sandali.webp` | 374×393 | 24 × 25.2 | 11 | 62, 70.5, 0° |
| `ogg-calzini.webp` | 317×144 | 13 × 5.9 | 7 | 30.5, 66, 8° |
| `ogg-costume.webp` | 436×393 | 28 × 25.2 | 12.4 | 30.6, 42, -6° |
| `ogg-cintura.webp` | 276×241 | 13 × 11.4 | 6.4 | 30.6, 82, 0° |
| `ogg-cappello.webp` | 472×480 | 32 × 32.5 | 17 | 62.6, 27.5, 0° |
| `ogg-sciarpa.webp` | 398×437 | 26 × 28.5 | 13.4 | 21.6, 79, 0° |
| `ogg-pigiama.webp` | 409×411 | 27 × 27.1 | 14.6 | 39.5, 28, 0° |
| `ogg-occhiali.webp` | 468×157 | 14.5 × 4.9 | 9 | 77.5, 47.5, -4° |
| `ogg-beauty.webp` | 801×390 | 27 × 13.1 | 16.6 | 76.6, 56, -3° |
| `ogg-spazzolino.webp` | 69×629 | 2 × 18.2 | 1.3 | 67.6, 49, 3° |
| `ogg-crema.webp` | 201×509 | 5.5 × 13.9 | 3.4 | 83.4, 81.5, 2° |
| `ogg-libro.webp` | 426×592 | 13.5 × 18.8 | 9 | 59.8, 51, 2° |
| `ogg-macchina.webp` | 445×393 | 14 × 12.4 | 8.6 | 70.6, 63.5, -5° |
| `ogg-cuffie.webp` | 443×487 | 17 × 18.7 | 10 | 61.5, 27, 0° |
| `ogg-caricatore.webp` | 536×270 | 16 × 8.1 | 8 | 81, 63.5, 0° |
| `ogg-ombrello.webp` | 519×286 | 20 × 11.0 | 12.4 | 77.9, 86, 4° |
| `ogg-borraccia.webp` | 677×204 | 22 × 6.6 | 14 | 63.5, 86.5, 0° |
| `ogg-passaporto.webp` | 284×379 | 9 × 12.0 | 5.4 | 82.3, 72.5, 3° |
| `ogg-taccuino.webp` | 460×492 | 14.5 × 15.5 | 9.6 | 72.5, 78, 0° |

Ordine di sovrapposizione provato: vestiti grandi, poi costume, calzini e cintura; a destra cappello, scarpe, sandali, beauty, libro, poi i piccoli.
`caricatore` è fatto di due pezzi (presa e cavo) nello stesso file e la presa è di tipo americano. `piena.webp` mostra una disposizione diversa da quella del gioco: fra il gioco e `v-chiude` serve un passaggio (per esempio il cambio di sezione).

Sul giallo del guscio c'era una chiazza rosata: è stata tolta allo stesso modo da foto e video.

**Crediti**: 18 foto (4,50, compresi un rifacimento di `casa` e `chiusa`) + video 8 s, 6 s e il rifacimento di `chiude` da 4 s (18,00) = **22,50**. Il primo `chiude` è stato scartato perché il guscio finiva con nervature diverse dal prodotto.

## File ricavati per l'impaginazione

Fatti dai file qui sopra senza generare niente di nuovo (0 crediti).

| file | da dove viene | a cosa serve |
|---|---|---|
| `s-casa`, `s-vicolo`, `s-binario`, `s-aeroporto`, `s-albergo`, `s-cappelliera` (`.webp` e `-p.webp`) | gli ambienti | la corsia gialla è dipinta nel pavimento, con la grana del materiale. In `s-aeroporto` la fascia alta è più chiara e in `s-binario` più scura, perché il menu si legga |
| `i-ruote`, `i-maniglia` (`.webp` e `-p.webp`) | `ruote`, `maniglia` | fondo portato al giallo della pagina |
| `kv-m.webp` | `kv` | posa ferma della prima scena per il telefono, ritagliata come `giro/p` (sul computer si usa `kv`) |
| `giro/dati.json`, `giro/p/` | `v-giro/g` | gli stessi 120 fotogrammi ritagliati per il telefono; sul computer si usa `v-giro/g` |
| `fondo.webp` | `v-giro` | il fondo vuoto del video (160×90): serve a separare luce e tinta |
| `lato-giallo`, `-moquette`, `-persiana`, `-calce`, `-treno.webp` | `lato` | il trolley di profilo nelle cinque tinte |
| `cinghie.webp` | `aperta` | le cinghie da sole, per farle passare sopra i vestiti |
| `ogg-*-p.webp` | `ogg-*` | gli oggetti per il telefono |

**Modificato**: in `ogg-scarpe.webp` ho tolto la macchia nera fra le due scarpe, scrivendo sul file. L'originale non era in git e non ne ho tenuto copia: se serve, si ritaglia di nuovo dal job `e89d9ecf-dab4-488d-9c59-b4cc407d85ff`.
