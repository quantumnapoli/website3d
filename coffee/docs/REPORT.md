# Coffee Cinematic Experience Lab: report finale

**Data:** 29/11/2026
**Branch:** `ccr-5c0225a5-kcl3jl`
**Portfolio:** https://coffee-cinematic-lab.netlify.app

## 1. Esito

| Ambito | Esito |
|---|---|
| Siti pubblicati e verificati | **10 su 10**, più la homepage portfolio (11 deploy Netlify) |
| Test automatico remoto (`scripts/test.mjs --remote`) | **11/11 PASS**, eseguito sugli URL pubblici dopo l'ultimo deploy, desktop 1440×900 e mobile 390×844 |
| LCP mobile, Lighthouse sul sito pubblicato | 0,84–1,26 s su 11/11 (obiettivo ≤ 2,5 s) ✓. Un run isolato di Pericaff ha dato 3,21 s, vedi §4 |
| CLS | 0–0,004 su 11/11 (obiettivo ≤ 0,1) ✓ |
| INP stimato in laboratorio (mobile, CPU 4×) | 48–184 ms su 11/11 (obiettivo ≤ 200 ms) ✓. Un run isolato di Moreno ha dato 216 ms, vedi §4 |
| Accessibilità WCAG 2.2 AA (`scripts/a11y.mjs`: axe-core 4.14 con i tag wcag2a/2aa/21a/21aa/22aa, 5 posizioni di scroll, desktop e mobile, più percorso con Tab) | **11/11 PASS**: 0 violazioni, focus visibile su ogni elemento, nessuna trappola. Lighthouse Accessibilità 100 su 11/11. Verifica automatica: niente test manuale con lettori di schermo, vedi §5 |
| TBT mobile, Lighthouse (indicatore di laboratorio, non obiettivo del brief) | prima del loading 152–502 ms (sopra 200 ms in 9 siti su 11, §4); **con il loading 305–818 ms, sopra 200 ms in 11 su 11**, vedi §10.3 |

Ogni brand ha ricerca, concept, moodboard, design system, storyboard, una sequenza CGI di 14,7–15,6 s guidata dallo scroll (16:9 per desktop e 9:16 nativo per mobile), da 7 a 10 sezioni, catalogo reale, percorso commerciale verso i canali ufficiali e nota «concept non ufficiale». La documentazione di ogni sito è in `apps/<slug>/docs/`.

## 2. I dieci siti

| # | Brand · concept | Regia: navigazione, tipografia, palette | Sez. | Sequenza (fotogrammi d/m) | Momenti cinematici principali |
|---|---|---|---|---|---|
| 01 | **Caffen** · The Architecture of Aroma | Indice laterale con linea di avanzamento · Geist + Cormorant · cemento, grafite, oro | 10 | 182 / 182 | Packshot ufficiale composto sul piedistallo; manifesto che si apre in clip-path; pianta delle linee in assonometria esplosa |
| 02 | **Caffè Moreno** · Napoli Energy | Ticker a pillola reattivo alla velocità · Anton + Archivo · rosso Moreno, blu notte | 9 | 181 / 151 | Titolo che esplode; wipe diagonali rossi; catalogo orizzontale trascinabile che si inclina con la velocità |
| 03 | **Kenon** · The Time Machine | Quadrante del tempo con lancette · Bodoni Moda + Newsreader + IBM Plex Mono · carta, seppia, ottone | 9 | 219 / 204 | Timeline orizzontale da seppia a colore; maschera circolare che sostituisce l'archivio del 1892 con i packshot attuali; orologio dell'epilogo che si riavvolge |
| 04 | **BrasCafè** · From Nature to Espresso | Barra a tappe Pianta → Tazzina · Fraunces + Instrument Sans · foglia, ciliegia, carta | 8 | 191 / 175 | Doppio binario (filiera generale CGI accanto ai soli fatti documentati); foglia che si chiude sull'acciaio dello stabilimento; finale che cresce da un seme |
| 05 | **Italmoka** · Born from Fire | Menu che si apre dalla fiamma · Bodoni Moda + Hanken Grotesk · brace e avorio | 7 | 179 / 149 | Torcia che rivela i 5 legni ufficiali; tostatura dal verde al bruno; braci su canvas |
| 06 | **Evan Caffè** · The Coffee Machine | HUD con spie e percentuale · Archivo (esteso) + IBM Plex Mono · acciaio e oro | 9 | 182 / 152 | Macchina CGI che si assembla (dichiarata rappresentazione); serranda di lamelle sull'esploso di 13 packshot; catalogo riordinato con GSAP Flip |
| 07 | **Pericaff** · Coffee & Cinema | Rullo delle scene SC. 1–9 · Abril Fatface + Bodoni Moda + Archivo · bianco e nero, rosso sipario | 9 | 188 / 126 | Letterbox 2.39:1 che si apre; iris e intervallo «Fine primo tempo»; catalogo a locandine |
| 08 | **Caffè OPERA** · The Art of Coffee | Pianta della galleria · Instrument Serif + Barlow · parete bianca, inchiostro, bronzo | 9 | 187 / 188 | Opera appesa che diventa schermo intero; sala dei maestri su piedistalli; varco con dolly-in |
| 09 | **Moka Extra** · The Velvet Experience | Monogramma e sipario di velluto · Bodoni Moda + Montserrat · bordeaux e oro | 8 | 156 / 156 | Velluto che rivela il packshot Velvet; lookbook orizzontale da rivista; sipario finale a ritroso |
| 10 | **Caffè ACO** · The Coffee Voyage | Linea di rotta con 7 tappe · Bricolage Grotesque + Courier Prime · nebbia marina che si scalda | 7 | 181 / 151 | Diario di bordo con rotta SVG disegnata dallo scroll; porta della torrefazione da 5600 K a 3200 K; oblò del manifesto di carico |

**Distinzione tra i siti.** Non c'è un template condiviso: il kit comune contiene solo il motore della sequenza e l'avvio di GSAP. Ogni sito ha componenti, CSS (431–649 righe) e navigazione propri.
- Nessuna coppia di font si ripete. Nella revisione ho cambiato la tipografia di ACO, che usava la stessa coppia di Evan.
- Restano in comune singoli caratteri molto diffusi: Bodoni Moda in 4 siti e Archivo in 3, sempre con abbinamenti e usi diversi.

## 3. Autenticità e verifiche richieste dal brief

| Brand | Verifica | Esito |
|---|---|---|
| Kenon | Fondazione 1892 | **Confermata** sul sito ufficiale (pagina Azienda, versione inglese) con foto d'archivio del brand. Il sito oggi parla di «cinque generazioni», non tre o quattro |
| Italmoka | Tostatura a legna | **Confermata** (titolo della homepage, post del 17/07/2024 con 5 legni, Charme Napoli). Sul sito ufficiale coesistono 1920 e 1928, quindi nel concept: «dagli anni Venti» con nota |
| BrasCafè | Filiera generale o pratiche documentate | Le due cose sono **separate visivamente**: la filiera generale è etichettata «CGI · rappresentazione», accanto solo i fatti documentati (import dal 1936, tostatura in proprio dagli anni '80, ISO 9001, BRC, 800 kg/h) |
| Evan Caffè | La macchina CGI non è l'impianto | Etichetta «rappresentazione cinematografica: non è l'impianto di Evan Caffè» in hero, anatomia, finale e footer; il processo reale è raccontato a parte, con le fonti |
| Pericaff | Roma anni '60 come scelta creativa | L'unico legame reale con il cinema è la frase ufficiale sulla bottega «vicino agli stabilimenti di posa della De Paolis»; il resto è dichiarato «nota di regia». La ragione sociale è corretta in Coffee and Coffee Group S.r.l. |
| Moka Extra | Il lusso è direzione artistica | Il brand non si dichiara premium. Il concept poggia su un fatto reale: la miscela «Velvet · morbido e vellutato» esiste |
| ACO | Legami con Genova | **Legame reale ma biografico**: il fondatore scoprì la torrefazione a Genova da bambino negli anni '30; ACO nasce a Ovada nel 1983. Nessuna rotta, importazione o fornitore inventati: la rotta è dichiarata decorativa |
| OPERA | Dati aziendali | Il sito non pubblica sede, città, anno o storia, quindi nel concept **non ci sono**: nel portfolio la sede è indicata come «non pubblicata» |

**Fotorealismo ed etichetta CGI.** Le sequenze sono fotorealistiche: keyframe 2k e clip a 1080p, con il packaging ricostruito sulle foto ufficiali. L'etichetta «CGI · rappresentazione» non riguarda la qualità dell'immagine: applica la regola 12 del brief, «non presentare contenuti generati come fotografie ufficiali».

Regole applicate a tutti i siti:
- Le immagini e i video generati sono etichettati «CGI · rappresentazione».
- Packshot, loghi e foto ufficiali sono indicati come tali.
- I prezzi compaiono solo dove sono pubblici sullo shop (BrasCafè, Evan, OPERA, ACO), con la data di rilevazione del 29/11/2026; altrove sono omessi.
- Ogni sito ha la `concept-note`, `noindex` (meta e header) e il link al sito ufficiale.

## 4. Prestazioni (misure reali, build di produzione, siti pubblicati)

Lighthouse 13 mobile (simulazione 4× CPU, rete lenta), prima esecuzione completa sui siti pubblicati. Per portfolio e ACO ci sono i valori dopo le ultime correzioni.

| Sito | Perf | LCP | CLS | TBT | TBT senza script Netlify¹ | INP stimato² |
|---|---|---|---|---|---|---|
| Portfolio | 97 | 0,97 s | 0,003 | 197 ms | 206 ms | 48 ms |
| Caffen | 89 | 1,05 s | 0,003 | 425 ms | 440 ms | 96–120 ms |
| Caffè Moreno | 93 | 1,02 s | 0,003 | 302 ms | 335 ms | 88–144 ms (un run 216) |
| Kenon | 92 | 0,95 s | 0,003 | 334 ms | 300 ms | 80 ms |
| BrasCafè | 91 | 0,94 s | 0,003 | 377 ms | 220 ms | 128 ms (prima della correzione 256) |
| Italmoka | 96 | 1,03 s | 0,003 | 217 ms | 281 ms | 136–184 ms |
| Evan Caffè | 87 | 1,09 s | 0,003 | 502 ms | 447 ms | 80–88 ms |
| Pericaff | 98 | 1,01 s | 0,003 | 166 ms | 345 ms | 88–104 ms (prima 192) |
| Caffè OPERA | 94 | 0,96 s | 0,003 | 286 ms | 273 ms | 72–80 ms |
| Moka Extra | 98 | 1,03 s | 0,003 | 152 ms | 309 ms | 96–144 ms |
| Caffè ACO | 88 | 0,93 s | 0,003 | 436 ms | 399 ms | 88–112 ms |

Desktop (siti pubblicati): prestazioni 100, LCP 0,26–0,77 s e TBT 0–72 ms su tutti gli 11 siti.

¹ Run separato con `--block='*/.netlify/scripts/hud*'`: è lo script che Netlify inietta per il badge «Powered by Netlify». Il TBT resta su valori simili, quindi **il badge non è la causa principale**: le differenze rientrano nella variabilità tra run (±150 ms su questa macchina condivisa).
² `scripts/inp.mjs`: mobile 390×844 con touch, CPU 4×. Misura tocchi su controlli in vista, uno scroll, un tocco sul contenuto e un tasto, e prende la durata massima degli eventi (PerformanceObserver). È una stima di laboratorio, non un dato da utenti reali. Gli intervalli sono il minimo e il massimo su 2–4 run.

**Risultato rispetto agli obiettivi del brief:**
- LCP ≤ 2,5 s, CLS ≤ 0,1 e INP ≤ 200 ms sono **rispettati** nelle misure riportate.
- Eccezioni isolate e non riprodotte: un LCP di 3,21 s di Pericaff, in un run con lo script Netlify bloccato e in parallelo ad altri carichi, contro 1,01 s nel run standard; un INP di 216 ms di Moreno, poi tre run di diagnosi a 88, 96 e 96 ms.
- **Il TBT mobile in laboratorio resta sopra 200 ms in 9 siti su 11.** Il brief non lo fissa come obiettivo, ma va segnalato. Il costo viene da:
  - il primo calcolo di stile e layout di pagine lunghe con molti pin;
  - l'idratazione di React/Next;
  - la preparazione degli ScrollTrigger, già spezzata in task brevi in tutti i siti.

  Trace di Evan, il caso peggiore: il task più lungo (306 ms con CPU 4×) è l'idratazione di React nel chunk del framework; in totale ci sono 1,3 s di stile e layout e 2,0 s di valutazione degli script durante il caricamento.

  Ridurlo ancora richiederebbe di ristrutturare l'idratazione di ogni sito: meno componenti client, regia secondaria caricata con import dinamico, idratazione progressiva. ACO ha già provato i confini Suspense senza scendere sotto i 399 ms. L'INP, cioè la reattività reale alle interazioni, è invece sotto 200 ms ovunque.
- **Peso**: la pagina iniziale pesa 5–8 MB su mobile (Moka Extra e OPERA circa 1–5 MB), perché i fotogrammi WebP si caricano in progressione subito dopo il poster. Non pesa sull'LCP né sul primo paint, ma su reti a consumo resta un costo.

**Interventi del coordinamento in questa fase:**
- **Portfolio**:
  - LCP da 5,8 s a 0,97 s: miniature da 10–30 KB al posto delle copertine da 900 px, poster delle card caricati solo vicino al viewport, titolo con animazione CSS che non aspetta JavaScript;
  - contrasti delle card calcolati in modo da soddisfare WCAG (accessibilità da 96 a 100).
- **BrasCafè e Pericaff**: la regia sotto la piega si costruiva dentro l'handler del primo tocco. Ora parte dopo il paint, a una sezione per frame inattivo (INP 256 → 128 ms e 192 → 88–104 ms).

## 5. Qualità, accessibilità, mobile

- **Accessibilità WCAG 2.2 AA**: l'audit dedicato (`scripts/a11y.mjs`) scorre ogni pagina in 5 posizioni (all'inizio e a 25, 50, 75 e 100 %) su desktop e mobile.
  - Esegue axe-core con i criteri WCAG 2.0, 2.1 e 2.2 di livello A e AA, compreso 2.5.8 Target Size.
  - Percorre la pagina con Tab, fino a 80 fermate, controllando focus visibile e assenza di trappole.
  - Alla prima esecuzione ha trovato **5 problemi reali**, che Lighthouse non segnalava perché guarda solo la pagina iniziale:
    - Moreno: voci della pillola a 2,3:1 sopra la lama rossa della hero;
    - Kenon: voci non attive della barra temporale mobile a 3,07:1;
    - BrasCafè: scala delle miscele scorrevole ma non raggiungibile da tastiera (2.1.1);
    - Pericaff: nota di regia che restava a metà opacità perché la dissolvenza era legata allo scroll;
    - OPERA: indicatore di focus sulle sale della pianta troppo sottile.
  - Tutti sono corretti e ripubblicati.
  - **Struttura per i lettori di schermo**, letta dall'albero di accessibilità: un solo `main`, `header`/banner, `footer`/contentinfo, `navigation` visibile o raggiungibile da un menu con `aria-expanded`, nessun salto nella gerarchia dei titoli, canvas e video con nome accessibile o esclusi con `aria-hidden`, immagini con `alt`.
    - Ha trovato altri 2 problemi, corretti: Moreno era senza landmark banner (ora la pillola è dentro un `<header>`); il portfolio su mobile nascondeva la navigazione senza alternativa (ora è una seconda riga dell'intestazione).
  - **Risultato finale: 11/11 PASS** (0 violazioni axe, struttura completa, focus visibile ovunque, nessuna trappola).
  - Lighthouse/axe dà inoltre 100 su tutti gli 11 siti. Ci sono skip link e focus visibile; la navigazione da tastiera è verificata a campione dagli agenti; `prefers-reduced-motion` disattiva pin e scrub e ferma la sequenza su un fotogramma (verificato via test dagli agenti).
  - **Non** è stato fatto un test con lettori di schermo reali (NVDA, VoiceOver, TalkBack): non sono disponibili in questo ambiente. La struttura che leggono è verificata automaticamente come descritto sopra; una prova manuale resta consigliata prima della diffusione.
- **Mobile**: ogni sito ha una sequenza 9:16 generata apposta, non ritagliata, una navigazione dedicata e il test a 390×844 con touch.
  - Il badge «Powered by Netlify» (201×64 px in basso a destra, iniettato dalla piattaforma) copriva le CTA fisse di Italmoka: tutti i siti ora lasciano libera quella zona e il test lo controlla automaticamente.
- **Difetti trovati e corretti nella revisione del coordinamento**:
  - titolo della hero di Evan tagliato («TORREFA…»);
  - CTA sotto il badge Netlify;
  - header mobile trasparenti sopra il testo;
  - coppia di font duplicata (ACO/Evan);
  - contrasti e LCP del portfolio;
  - INP di BrasCafè.
- **Non verificati**: dispositivi fisici iOS e Android, Safari e Firefox, fps reali durante lo scrub, INP da utenti reali.

## 6. Produzione video (Higgsfield)

- **Modelli**: GPT Image 2.6 Flare (keyframe 2k), MAGI-2 a 1080p (clip da 4–6 s concatenate sull'ultimo fotogramma reale), remove_background per scontornare i packshot ufficiali.
- **Crediti dichiarati dagli agenti**, sommando le stime ufficiali job per job: Caffen ≈ 116,5 · Moreno 99,75 · Kenon ≈ 97,5 · BrasCafè ≈ 124 · Italmoka 106,5 · Evan ≈ 95 · Pericaff ≈ 112,25 · OPERA 114,75 · Moka Extra ≤ 134 · ACO ≈ 103,5. Il totale dichiarato è circa 1.104–1.118, tutti i siti sotto il budget di 300.
- **Consumo reale dal saldo dell'account**: da 7.125,25 a 5.679,5, cioè **1.445,75 crediti** (circa 145 per sito).
  - La differenza di circa 330 rispetto al dichiarato viene da operazioni che lo strumento non quota (scontorni, importazioni di immagini, un upscale scartato) e non è attribuibile ai singoli siti.
  - Lo strumento `transactions` restituiva un errore di schema, quindi non c'è un consuntivo job per job.
  - Il saldo può includere anche attività sull'account esterne a questa sessione.

## 7. Blocchi e limiti (documentati come richiesto)

1. **Italmoka.com non accessibile**: il certificato HTTPS è scaduto e intestato a webx.aruba.it, e il proxy dell'ambiente rifiuta l'HTTP in chiaro.
   - La verifica TLS **non** è stata disattivata.
   - La ricerca usa i risultati di ricerca di italmoka.com e fonti terze (Beverfood, Charme Napoli).
   - Logo, packaging e font ufficiali non sono recuperabili: il nome è composto tipograficamente e non è usato nessun packaging, come dichiarato nella concept-note.
2. **Shop e domini bloccati dal proxy di questa sessione**: shop.caffen.it, alcuni social che richiedono il login, archive.org. Sono stati usati solo i link pubblicati sui siti ufficiali; per gli shop di Evan le immagini sono state importate via Higgsfield.
3. **Diritti d'uso**: loghi, packshot e foto ufficiali sono usati a scopo dimostrativo, attribuiti ai titolari, in pagine `noindex` con nota di non affiliazione.
   - **Le condizioni d'uso non sono state verificate con i brand**, perché non esiste un canale per farlo da qui.
   - Prima di qualsiasi diffusione pubblica o commerciale va ottenuta l'autorizzazione dei titolari (regola 12 del brief). Fino ad allora i siti vanno considerati materiale di presentazione privato.
4. **Badge Netlify**: è iniettato dalla piattaforma e non è rimovibile con gli strumenti disponibili qui. Si disattiva dalle impostazioni del progetto Netlify, se il piano lo consente; non è stato nascosto via CSS.
5. **Proxy di uscita sotto carico**: durante alcuni test remoti il proxy dell'ambiente ha restituito 502 su richieste parallele. Le stesse URL rispondono 200 in sequenza. Il test distingue ora un errore reale (5xx persistente) da un guasto di trasporto (200 al nuovo tentativo); l'esecuzione finale è passata senza nessuno dei due.
6. **Font ufficiali** (per esempio Intelo per Kenon): non usati perché la licenza non è nota; ci sono equivalenti Google Fonts self-hosted.
7. **Risoluzione degli asset ufficiali**: alcuni packshot e loghi esistono solo a 300–600 px (Pericaff, ACO, BrasCafè) e sulle superfici grandi risultano morbidi.

## 7-bis. Decisioni del committente sui punti aperti (29/11/2026)

| Punto | Decisione |
|---|---|
| TBT mobile sopra 200 ms (indicatore di laboratorio, non obiettivo del brief) | **Accettato così.** Nessuna ristrutturazione dell'idratazione; resta documentato al §4 |
| Diritti d'uso di loghi, packshot e foto ufficiali | **Gestiti dal committente**: chiederà l'autorizzazione ai brand prima di diffondere i siti. Gli asset restano attribuiti, su pagine `noindex` con nota di non affiliazione |
| Italmoka: sito ufficiale non raggiungibile (certificato scaduto) | **Versione attuale approvata**: nome in tipografia, nessun packaging ufficiale, come dichiarato nella concept-note |
| Badge «Powered by Netlify» (iniettato da Netlify su tutti gli 11 siti) | **Lo spegne il committente dalla dashboard Netlify** (Project configuration → General → Powered by Netlify badge, un progetto alla volta). Non è nascosto via CSS; le fonti terze indicano che sul piano Free potrebbe richiedere un piano a pagamento, da verificare. A impostazione cambiata si ricontrolla con `curl` che `/.netlify/scripts/hud` non compaia più nell'HTML |
| Collegamento «← Lab» dai siti al portfolio | **Rimosso da tutti i 10 siti** (navigazione, menu e footer): dal Lab si arriva ai siti, non viceversa |
| Test con lettori di schermo reali | Non eseguibile in questo ambiente. La struttura letta dai lettori di schermo è verificata in automatico (§5); la prova manuale resta raccomandata prima della diffusione |

## 8. Criteri di accettazione (§11 del brief)

| # | Criterio | Esito per i 10 siti |
|---|---|---|
| 1 | Ricerca sul brand | ✓ `docs/RESEARCH.md` con fonti, cosa è verificato e cosa no |
| 2 | Concept creativo | ✓ `docs/CREATIVE.md` e `moodboard.jpg` |
| 3 | Design system coerente con l'identità | ✓ `docs/DESIGN-SYSTEM.md`: palette dai colori del brand, tipografia distinta per sito |
| 4 | Storyboard completo | ✓ `docs/STORYBOARD.md`: 6 beat, prompt, fotogrammi iniziali e finali, job id e crediti |
| 5 | Asset video generati e integrati | ✓ sequenze desktop e mobile in `public/seq/`, anteprime per il portfolio |
| 6 | Lo scroll controlla le sequenze | ✓ verificato dal test: i fotogrammi cambiano con lo scroll, almeno 3 stati campionati |
| 7 | Sezioni narrative complete | ✓ da 7 a 10 sezioni, nessun placeholder |
| 8 | Catalogo con prodotti autentici | ✓ nomi, formati e composizioni dai siti e dagli shop ufficiali |
| 9 | La navigazione funziona | ✓ test e verifica INP sui controlli in vista; ancore e menu provati dagli agenti |
| 10 | Versione mobile verificata | ✓ test 390×844 con touch, sequenze 9:16, screenshot revisionati. Mancano i dispositivi fisici |
| 11 | Prestazioni misurate | ✓ Lighthouse desktop e mobile e INP stimato sui siti pubblicati (§4) |
| 12 | Pubblicato e deployment verificato | ✓ 11/11 PASS sui siti pubblicati dopo l'ultimo deploy |

**Autovalutazioni** dichiarate dagli agenti: 8,5–9,5 su tutti i criteri creativi, 7–8,5 sulle prestazioni. Sono valutazioni interne e non misure. La revisione del coordinamento ha corretto i difetti visivi elencati al §5.

## 10. Loading e animazione d'ingresso (aggiunta del 29/11/2026)

Ogni sito ha un **loading proprio** che racconta il concept con il linguaggio del suo design system, seguito da un'**animazione d'ingresso nella hero**. Il motore tecnico è condiviso (`packages/kit/src/preloader.ts`) e la grafica no: nessun loading riusa quella di un altro sito. La specifica è in [`LOADER-GUIDE.md`](LOADER-GUIDE.md); idea, tempi e verifiche di ogni sito sono in `apps/<slug>/docs/CREATIVE.md` («Loading e ingresso») e `QA.md`.

### 10.1 I dieci loading

| Sito | Loading | Uscita | Ingresso nella hero |
|---|---|---|---|
| Portfolio | dieci fotogrammi che si impressionano, uno per concept | dieci pannelli colorati che si aprono verso l'alto | titolo per righe, parete di copertine a tessere sparse |
| Caffen | tavola d'architetto che si disegna, livelli 00→100 | sei solai di cemento che scorrono alternati | titolo a corsi di muratura, indice laterale che si traccia |
| Caffè Moreno | «NAPOLI» a lettere enormi che si riempie di rosso | lama diagonale rossa | lettere del titolo che si riassemblano, pillola con ticker che sale |
| Kenon | quadrante con lancette all'indietro, anni 2026→1892 | iride circolare; il quadrante atterra su quello fisso | titolo composto dal centro, seppia → colore |
| BrasCafè | germoglio che cresce, ciliegia da verde a rossa | apertura a forma di seme | titolo che cresce lettera per lettera, note botaniche |
| Italmoka | scintilla e miccia che brucia sotto il nome | bagliore di luce che inonda lo schermo | titolo che si accende parola per parola, braci |
| Evan Caffè | serranda chiusa con pannello, manometro, log «CHECK 01/09» | lamelle d'acciaio che si sollevano a scatti | HUD con test delle lampade, titolo a scatti |
| Pericaff | cartello di pellicola, conto alla rovescia 8→2 | flash singolo e bande letterbox che si aprono | ciak, titoli di testa a stacco netto |
| Caffè OPERA | pianta della galleria, sale che si accendono, goccia | portale che cresce fino a tutto schermo | opera appesa illuminata dal faretto |
| Moka Extra | velluto chiuso, monogramma ricamato da un filo d'oro | sipario: due ante che si aprono | titolo in Bodoni che emerge lentamente |
| Caffè ACO | carta nautica, rotta e coordinate, faro | nebbia che si alza | timbro «GENOVA · ANNI '30», titolo da freddo a caldo |

### 10.2 Cosa fa il motore condiviso
- **Progresso reale**, non finto: font, immagine di apertura, primi fotogrammi della sequenza e immagini a scelta. Il progresso mostrato non è mai più veloce di un tempo minimo (circa 1,5 s) né più lento di un massimo (7 s), con un lieve «respiro» iniziale se la rete è lenta.
- **Fasi** su `<html data-intro="loading|reveal|done">` e variabile `--pre` (0–1) sull'overlay per la grafica pilotata da CSS.
- **Scroll bloccato** mentre il loading è visibile e resto della pagina `inert`; verificato con swipe, rotella e tasti su desktop e mobile (la pagina resta a 0, poi lo scroll riparte).
- **Lettori di schermo**: annuncio dell'avanzamento e del completamento. **`prefers-reduced-motion`** e deep link (`#ancora`): solo una dissolvenza breve.
- **Rete di sicurezza**: senza JavaScript l'overlay è nascosto da un `<noscript>`; con JavaScript rotto svanisce da solo dopo 14 s; in ogni caso il kit chiude il loading.

### 10.3 Misure sui siti pubblicati (stato finale)

| Sito | Loading desktop / mobile | LCP mobile | CLS mobile | INP stimato | TBT mobile: prima → ora |
|---|---|---|---|---|---|
| Portfolio | 3,6 / 3,5 s | 0,88 s | 0,003 | 64 ms | 197 → 335 ms |
| Caffen | 3,5 / 3,4 s | 0,97 s | 0,003 | 112 ms | 425 → 575 ms |
| Caffè Moreno | 3,0 / 2,9 s | 1,00 s | 0,004 | 128 ms | 302 → 478 ms |
| Kenon | 3,6 / 3,3 s | 1,19 s | 0,003 | 104 ms | 334 → 412 ms |
| BrasCafè | 3,5 / 3,4 s | 0,96 s | 0,003 | 120 ms | 377 → 411 ms |
| Italmoka | 3,3 / 3,3 s | 0,92 s | 0,003 | 144 ms | 217 → 564 ms |
| Evan Caffè | 3,2 / 3,2 s | 0,95 s | 0,003 | 104 ms | 502 → 647 ms |
| Pericaff | 3,2 / 3,2 s | 0,94 s | 0,003 | 96 ms | 166 → 305 ms |
| Caffè OPERA | 3,5 / 3,5 s | 0,93 s | 0,004 | 96 ms | 286 → 333 ms |
| Moka Extra | 3,4 / 3,4 s | 0,95 s | 0,003 | 104 ms | 152 → 424 ms |
| Caffè ACO | 3,4 / 3,4 s | 0,96 s | 0,003 | 112 ms | 436 → 818 ms |

- **Test sui siti pubblicati: 11/11 PASS**, compreso il controllo che il loading sia nell'HTML iniziale, che abbia il fallback `noscript`, che termini (`data-intro="done"`) e che non lasci overlay o elementi `inert`. **Audit WCAG 2.2 AA: 11/11 PASS** (0 violazioni, focus visibile, nessuna trappola). CLS misurato fino a fine loading e ingresso: massimo 0,015 su desktop e 0,003 su mobile.
- LCP, CLS e INP restano entro gli obiettivi del brief su tutti gli 11 siti.
- **Il TBT mobile è peggiorato di circa 50–380 ms** (mediana circa +140 ms) rispetto alla misura precedente. Le misure sono singole e oscillano di ±150 ms su questa macchina condivisa, ma il verso è costante su tutti i siti e il confronto prima/dopo di Kenon con CPU rallentata dà un costo reale di circa 250 ms di blocco. Il TBT era già sopra i 200 ms prima del loading (§4) e non è un obiettivo del brief, ma va dichiarato. Le cause sono il lavoro in più all'avvio (loading, stati iniziali dell'ingresso, timeline), non lo script di Netlify. I casi peggiori sono ACO (818 ms), Evan (647 ms) e Caffen (575 ms). Ridurlo richiede di alleggerire grafica e avvio di ogni loading.

### 10.4 Problemi trovati e risolti
- **Layout shift (CLS 0,22)**: il primo loading animava `width` e `height` dei fotogrammi e Chrome li conta anche in un overlay fisso. Regola per tutti: animare solo `transform`, `opacity` e `clip-path`. Il test ora misura il CLS fino a fine ingresso.
- **Errore di idratazione React #418 solo su Netlify**: Netlify inietta un commento HTML nell'`<head>`; un `<head>` dichiarato nel layout con un `<noscript>` non si idrata più. Il `<noscript>` va nel `<body>`. In locale non si vedeva: lo intercetta `test.mjs --remote`.
- **LCP fino a 8,6 s** su Pericaff, Italmoka e ACO: il testo che l'ingresso nascondeva fino a fine loading diventava il candidato LCP a fine ingresso. Corretto lasciando il testo sempre dipinto o impostando gli stati iniziali dopo il primo LCP.
- **CLS da cambio di font**: su Moreno (Anton) e OPERA (Instrument Serif) il testo cambiava ingombro quando arrivava il font, in modo intermittente. Corretto con `display: block` e larghezze fisse, o con righe che non dipendono dal font. Trovato con il nuovo `scripts/cls.mjs`, che ripete il caricamento e stampa gli elementi che si muovono.
- **Viewport mobile gonfiato** su Evan e OPERA (un pannello più largo dello schermo allargava il viewport a 663 e 404 px): corretto con `overflow-x: clip`; il test ora lo controlla su mobile.
- **Rete lenta**: il JavaScript arriva tardi e il loading può durare fino a circa 8 s (7 s di massimo del kit più l'uscita). Prima dell'idratazione si vede già il markup del server con un avanzamento in solo CSS, quindi non appare fermo.

### 10.5 Non verificato
- Reduced-motion con screenshot su tutti i siti (verificato su alcuni e per lettura del codice sugli altri); dispositivi fisici; Safari e Firefox (alcuni loading usano `@property`, `offset-path` o `max()` in `calc()`, che il resto del sito non richiede); lettori di schermo reali.

### 10.6 BrasCafè: hero e finale sostituiti (30/11/2026)
Su richiesta del committente il film «filiera» di BrasCafè (clip MAGI-2 concatenate con dissolvenze) è stato sostituito da **un unico video MAGI-2 da 10 s** scelto dal committente (piantagione → ciliegia → chicco → tostatura → macinatura → espresso). Esiste solo in 16:9: su mobile è un ritaglio centrale 9:16. La sequenza «espresso» del finale (tazzina sovrapposta) è un piano sequenza MiniMax H3 da 8 s. Un primo hero MiniMax H3 è stato pubblicato e poi sostituito; le 8 clip generate sono costate 128 crediti, oltre il budget dato dal committente. Le cartelle dei fotogrammi hanno nomi nuovi (`hero-magi`, `tazzina-h3`) perché `/seq/*` ha cache di 7 giorni. Dettagli in `apps/brascafe/docs/STORYBOARD.md`.

### 10.7 Effetti interattivi (1/12/2026)
Su richiesta del committente ogni sito ha ricevuto un effetto interattivo proprio, coerente con il concept, in `apps/<slug>/components/Fx.tsx` (nessun componente condiviso: il kit fornisce solo `gsap` e `onReveal`).

| Sito | Effetto | Desktop (puntatore) | Touch |
|---|---|---|---|
| Caffen | Tavolo da disegno | mirino a fili d'oro con quota X·Y, schede inclinate come lastre, bottoni magnetici | il tocco incrocia i fili e legge la quota |
| Kenon | Echi del tempo | cinque anelli d'ottone in ritardo l'uno sull'altro, quadrante con lancetta sui comandi, bottoni con elastico | il tocco è un rintocco di anelli |
| BrasCafè | Polline e rugiada | polline su canvas che si scosta dal puntatore, goccia di rugiada che segue il cursore | polline ridotto (13 granelli) |
| Italmoka | Scintille | faville dal puntatore, colpo di mantice al clic, brace nei bottoni | faville al tocco |
| Evan Caffè | Aggancio | mirino a squadrette che aggancia i comandi e ne legge tipo e misura | aggancio del comando toccato |
| Pericaff | Occhio di bue | seguipersona caldo con sala abbassata del 34 %, bottoni magnetici | lampo di proiettore al tocco |
| Caffè OPERA | Visita guidata | disco di bronzo, cartellino «Vedi» sulle opere, cornici che si inclinano | il disco pulsa nel punto toccato |
| Moka Extra | Carezza sul velluto | due riflessi (cremisi e oro) che inseguono il gesto, filo di luce sui bottoni d'oro | riflessi che vagano da soli (CSS) |
| Caffè ACO | Scia e rotta | cerchi d'acqua dietro il puntatore, bussola con rotta in gradi | sasso nell'acqua al tocco |
| Portfolio | — | schede inclinate verso il puntatore con riflesso sull'anteprima | — |

- **Regole comuni**: partono dopo il loading (`onReveal`); elementi decorativi `aria-hidden` con `pointer-events: none`; il cursore di sistema resta visibile; solo `transform`/`opacity` o canvas a densità 1; i canvas di Italmoka e ACO disegnano solo finché c'è qualcosa in movimento; nessun effetto con `prefers-reduced-motion`.
- **Trappola trovata**: GSAP ingloba le proprietà CSS `scale`/`rotate` dell'elemento che anima e le azzera inline, quindi gli stati via classe (`.is-hot`) non si applicavano. Gli stati stanno ora su un elemento figlio che GSAP non tocca.
- **Caffè Moreno non è stato toccato**: la versione online contiene lavoro di un'altra sessione (sezione «Lo spot», nuova cronologia) che non è in questo ramo; ripubblicare dal ramo l'avrebbe cancellato.
- **Prestazioni dopo gli effetti** (Lighthouse mobile sui siti pubblicati, una misura per sito, variabilità ±150 ms su questa macchina):

| Sito | Performance | LCP | CLS | TBT: prima degli effetti → ora |
|---|---|---|---|---|
| Caffen | 87 | 1,19 s | 0,003 | 575 → 426 ms |
| Kenon | 87 | 1,03 s | 0,003 | 412 → 393 ms |
| BrasCafè | 84 | 1,07 s | 0,003 | 411 → 455 ms |
| Italmoka | 84 | 1,01 s | 0,003 | 564 → 430 ms |
| Evan Caffè | 88 | 0,98 s | 0,003 | 647 → 439 ms |
| Pericaff | 87 | 1,05 s | 0,003 | 305 → 459 ms |
| Caffè OPERA | 85 | 1,04 s | 0,004 | 333 → 432 ms |
| Moka Extra | 88 | 1,05 s | 0,003 | 424 → 415 ms |
| Caffè ACO | 81 | 1,06 s | 0,003 | 818 → 567 ms |

  Le differenze stanno dentro la variabilità della misura: gli effetti non hanno spostato LCP, CLS né accessibilità (100 ovunque), e non c'è un peggioramento sistematico del TBT. Pericaff e OPERA risultano più alti di 100–150 ms su misura singola: da ricontrollare con più giri.
- **Ottimizzazione: diagnosi fatta, correzione no.** Il TBT mobile resta tra 390 e 570 ms. Profilo CPU di ACO (mobile, CPU 4×, `scratchpad/fx/prof.cjs`): un primo task di circa 700 ms è quasi tutto lavoro del browser sull'HTML iniziale (460 ms) più la valutazione dei chunk (140 ms); seguono tre task da 330–410 ms, durante il loading, dentro GSAP/ScrollTrigger (creazione dei trigger delle sezioni e ricalcolo delle posizioni). Loading ed effetti non compaiono tra le voci pesanti. Per scendere sotto 200 ms serve spezzare la creazione dei trigger in passi sotto i 50 ms e rimandare quelli sotto la piega a dopo l'ingresso: è un intervento sulla regia di ogni sito, da fare e verificare uno alla volta.

### 10.8 Audio d'ambiente (2/12/2026)
Ogni sito (tranne Caffè Moreno) e il portfolio hanno un audio d'ambiente proprio in `apps/<slug>/components/Sound.tsx`, **sintetizzato nel browser con Web Audio**: nessun file audio, nessun credito di generazione, nessun peso in più sulla rete.

| Sito | Paesaggio sonoro | Livello misurato (RMS / picco) |
|---|---|---|
| Caffen | galleria di cemento: aria, bordone a quinte, note di metallo | 0,09 / 0,26 |
| Kenon | stanza dell'orologio: ticchettio, bordone, rintocco ogni 16 battiti | 0,08 / 0,21 |
| BrasCafè | piantagione all'alba: vento che respira, richiami di uccelli | 0,08 / 0,25 |
| Italmoka | fuoco di legna: brace e scoppiettii | 0,12 / 0,34 |
| Evan Caffè | sala macchine: ronzio a 50 Hz, ventola, sfiato e relè | 0,08 / 0,16 |
| Pericaff | cabina di proiezione: 24 scatti al secondo, motore, giunte | 0,08 / 0,19 |
| Caffè OPERA | sala del museo: accordo sospeso che respira, due note che scendono | 0,09 / 0,25 |
| Moka Extra | velluto: accordo grave dietro un filtro lento, carezze | 0,07 / 0,22 |
| Caffè ACO | porto all'alba: risacca, campana della boa, sirena lontana | 0,11 / 0,30 |
| Portfolio | laboratorio: tappeto di tre note, coppie di note chiare | 0,13 / 0,33 |

- **Avvio**: solo dal pulsante `.snd` (i browser bloccano l'audio automatico e un sito che suona da solo è un problema di accessibilità). Sfumatura in ingresso di 1,8 s, spegnimento in 0,5 s, sospensione a scheda nascosta.
- **Verifica** (`scripts/sound-check.cjs`, desktop e mobile, build locale): il contesto audio è attivo dopo il clic, all'uscita arriva segnale (i valori in tabella: livello moderato, picco sempre sotto 0,35 quindi nessuna distorsione), dopo lo spegnimento torna il silenzio (RMS 0), e il pulsante non copre altri comandi in sei posizioni di scroll. Sui siti pubblicati: test e audit WCAG 2.2 AA PASS su tutti e dieci.
- **Posizione del pulsante**: a metà del bordo destro, salvo dove c'era già qualcosa: Evan al 34 % (pannello delle tappe), Pericaff al 60 % (sottotitolo), Moka Extra e ACO sul bordo sinistro su desktop (numeri romani e barra delle tappe a destra), portfolio in basso a sinistra (a metà bordo passava sopra i link «sito ufficiale» dell'indice). Su OPERA mobile sfiora l'angolo dell'immagine di un prodotto del catalogo, che è un link decorativo duplicato.
- **Limite della verifica**: i livelli sono misurati, il timbro no. Nessuno ha ascoltato il risultato: resa e volume relativo vanno giudicati a orecchio.

## 9. Riproduzione

Vedi [`../README.md`](../README.md) per struttura, pipeline, comandi di build, test e pubblicazione.

Gli output dei test (screenshot e JSON) sono in `.test-output/coffee/`, fuori da git:
- `all-remote/` per i test remoti;
- `lighthouse/` per i rapporti Lighthouse;
- `inp/` per le stime INP.
