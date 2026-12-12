# TEMPESTA — Beyond the Atmosphere

Sito 04 di **Five Impossible Websites (Vol. 03)**, la collezione di cinque esperienze 3D in tempo reale di
Two Buttons — Creative Tech Studio. Regole comuni, nucleo condiviso e regia dei cinque siti: `docs/COLLECTION-VOL3.md`.

TEMPESTA è un **brand immaginario**: nessun cliente, premio, certificazione, risultato scientifico, prezzo o contatto
reale. I numeri della striscia strumenti sono quelli del simulatore: **simulazione creativa, non misure né previsioni**.

- Settore: meteorologia avanzata, ricerca climatica, fenomeni atmosferici (`sector: "weather"` nel registro, a cura del coordinatore)
- Stack: HTML/CSS/JS statici, Three.js r170 (WebGL2), GSAP + ScrollTrigger, Lenis, nucleo `shared/engine/vol3/`
- Solo codice: nessun video, foto, immagine generata, file audio, CDN. Font in locale (`fonts/`)

## Prompt del progetto

Sezione "WEBSITE 04 — TEMPESTA" del prompt del committente, riportata testuale. Il prompt completo, le regole comuni
ai cinque siti e la regia tecnica (§4.4) sono in `docs/COLLECTION-VOL3.md`.

```text
WEBSITE 04 — TEMPESTA

Beyond the Atmosphere

Settore

Meteorologia avanzata, ricerca climatica, fenomeni atmosferici e tecnologie di previsione.

Concept

Un simulatore atmosferico immersivo.

Il visitatore non osserva semplicemente i fenomeni meteorologici: entra al loro interno.

Identità visiva

* Blu atmosferico.
* Grigio temporale.
* Bianco elettrico.
* Nero profondo.
* Accenti arancioni.
* Tipografia tecnica ed editoriale.

L’estetica deve ricordare una produzione cinematografica scientifica, con una forte componente emozionale.

Hero experience

Il visitatore si trova sopra un oceano tridimensionale.

All’orizzonte si sta formando un’enorme tempesta.

Le nuvole si muovono, il mare reagisce al vento e l’atmosfera cambia progressivamente.

Un lampo illumina l’intera scena.

La telecamera avanza lentamente verso il centro della perturbazione.

Il titolo emerge tra le nuvole:

CHAOS HAS A PATTERN.

Esperienza durante lo scroll

Il visitatore attraversa differenti fenomeni atmosferici:

1. Oceano e formazione delle nuvole.
2. Temporale elettrico.
3. Vortice atmosferico.
4. Tempesta di sabbia.
5. Aurora boreale.
6. Ritorno alla calma.

Ogni fenomeno deve essere generato attraverso tecniche di rendering procedurale e simulazioni visive.

La telecamera deve muoversi in modo cinematografico, mantenendo sempre una percezione chiara dello spazio.

Interazione distintiva

Realizza una console meteorologica interattiva che permetta di modificare:

* Intensità del vento.
* Densità delle nuvole.
* Precipitazioni.
* Turbolenza.
* Illuminazione atmosferica.
* Attività elettrica.

La scena deve reagire realmente alle modifiche.

L’utente deve poter trasformare un ambiente tranquillo in una tempesta spettacolare e riportarlo alla calma.

La simulazione ha finalità creative e dimostrative, non di previsione meteorologica scientifica.

Finale

La tempesta si dissolve.

La telecamera sale sopra le nuvole.

La luce del sole attraversa l’atmosfera.

L’intero ambiente assume una tonalità calda e silenziosa.

Compare il logo TEMPESTA.

Tecnologie dominanti

Volumetric cloud raymarching, ocean shaders, procedural lightning, GPU particles, atmospheric scattering, wind simulation e dynamic lighting.
```

## Art direction e sistema visivo

**Idea.** Un documentario scientifico girato dentro il tempo atmosferico. Il sito non mostra una galleria di fenomeni:
è **un solo simulatore** che lo scroll attraversa. Le stesse sei manopole (vento, nubi, precipitazioni, turbolenza,
luce, elettricità) producono il mare calmo, il temporale, il vortice, la tempesta di sabbia, la notte dell'aurora e
l'alba finale. "Chaos has a pattern": il disegno si vede solo cambiando punto di vista (da sotto è violenza, dall'alto
è una spirale).

**Palette** (dal prompt): blu atmosferico `#3f6f9f`, grigio temporale `#4a525c`, bianco elettrico `#f2f7ff`,
nero profondo `#05070a`, arancione di segnalazione `#ff7a2e` (solo stato attivo, numeri di battuta, bordo del preset
"Tempesta"). I colori della scena non sono fissati a mano per battuta: escono da `js/look.js` a partire dall'ora del
giorno ("luce atmosferica" → elevazione del sole) e da copertura, pioggia e polvere.

**Tipografia.** Cormorant (light e corsivo) per i titoli, trattati come cartelli di un film: grandi, in corsivo, in
basso nel quadro, con molta aria. Sofia Sans Extra Condensed maiuscolo e spaziato per tutto ciò che è dato o comando
(strumenti, etichette, console). Titoli e claim del prompt restano in inglese con `lang="en"`.

**Marchio.** Isobare a spirale spezzate: tre archi per braccio, due bracci, come un vortice letto su una carta
sinottica. `media/mark.svg` (solo marchio), `media/logo.svg` (marchio + logotipo monolinea disegnato a mano, senza
font incorporati), `media/favicon.svg`.

**Interfaccia.** Due fasce cinematografiche sottili in HTML. In alto marchio, claim e il tasto Console, sempre
presente. In basso la **striscia strumenti** (quota della camera, vento, copertura in ottavi, dichiarazione
"Simulazione creativa") e la **striscia sinottica**: sei glifi disegnati a mano, uno per fenomeno, che sono la
navigazione. È acceso un glifo solo per volta, quello della battuta corrente (bianco pieno e barra arancio); al
passaggio del puntatore gli altri si schiariscono senza arrivare al bianco, e il glifo appena premuto non resta
schiarito mentre il puntatore gli è ancora sopra. Il loader è un vortice che si forma in base all'avanzamento reale del caricamento (fette del volume di
rumore, compilazione degli shader).

## Storyboard

Lunghezza totale 2120 vh. `p` è l'avanzamento dello scroll (0..1).

| Battuta | Scroll (p) | 3D | Camera | Testo | Transizione |
|---|---|---|---|---|---|
| Hero | 0 – 0,10 | Mare al tramonto, cielo quasi sgombro, una cella temporalesca all'orizzonte; primo fulmine circa un secondo dopo l'uscita del loader | A pelo d'acqua (7 → 13 m), avanza piano verso la cella | "Chaos has a pattern." + invito a scorrere | La copertura cresce, il vento sale |
| 1 · Oceano e formazione delle nuvole | 0,10 – 0,22 | Le nubi crescono in altezza e si chiudono, il mare si alza, il sole scende dietro la perturbazione | Sale a 150 → 300 m sotto le basi | Titolo, testo, "Linea Osservazione" | Copertura 0,5 → 0,7, prime precipitazioni |
| 2 · Temporale elettrico | 0,22 – 0,34 | Sotto la base della nube: sole basso che passa sotto lo strato, colonne di pioggia, mare grosso con schiuma, fulmini ramificati che illuminano la nube dall'interno | 150 – 260 m, dentro la cella | Titolo, testo, "Linea Allerta" | La cella si organizza: parte la vorticità |
| 3 · Vortice atmosferico | 0,34 – 0,49 | Dall'alto: bracci a spirale, muro dell'occhio, occhio con il mare sotto; il rumore delle nubi ruota con i bracci | Sale attraverso la nube fino a ~11 km, vira con rollio, scende nell'occhio | Titolo, testo, "Linea Modelli" | Nell'occhio il vento cade |
| 4 · Tempesta di sabbia | 0,49 – 0,62 | La stessa superficie passa da mare a duna (stessa funzione d'altezza); il muro scende a terra, diventa polvere ocra, l'occhio si stringe fino al velo totale | Rasoterra (26 – 28 m) sulle dune | Titolo, testo, "Linea Campo" | Sotto il velo la sabbia torna acqua e la luce se ne va |
| 5 · Aurora boreale | 0,62 – 0,75 | Notte polare: tende di luce verdi e viola, stelle, riflesso sul mare fermo, poche nubi basse | Ferma sull'acqua, lo sguardo sale | Titolo, testo, "Linea Alta atmosfera" | L'aurora si spegne, arriva la prima luce |
| Console | 0,75 – 0,85 | Mare calmo all'alba: la base neutra su cui costruire una tempesta | Ferma, orizzonte a metà quadro | "Sei parametri, una sola atmosfera" + "Apri la console" + dichiarazione di simulazione | Un ultimo groppo |
| 6 · Ritorno alla calma e finale | 0,85 – 1 | Il groppo si scioglie; sopra lo strato, mare di nubi e sole caldo di fronte | Sale attraverso le nubi fino a 3500 m | Titolo e testo; poi logo TEMPESTA, claim, frase di chiusura, "Ricomincia", nota di concept | "Ricomincia" torna all'hero attraverso il buio |

## Tecnologie e perché

- **Raymarching volumetrico delle nubi** (prompt: "volumetric cloud raymarching"): è l'unico modo di avere la stessa
  nube vista da sotto, da dentro e da sopra, con luce che la attraversa. Una geometria o delle sprite non reggono il
  passaggio "sotto la base → dentro → sopra il vortice".
- **Volume di rumore 3D generato sulla GPU** (64³, RGBA8, ripetibile): il raymarching legge la densità centinaia di
  volte per pixel; una lettura trilineare costa molto meno del rumore procedurale calcolato a ogni passo.
- **Campo d'altezza in raymarching per mare e dune** ("ocean shaders"): una sola funzione `H(x, z)` che interpola tra
  onde e dune permette la trasformazione mare → sabbia senza cambiare scena.
- **Fulmini procedurali sulla CPU** ("procedural lightning"): spostamento ricorsivo del punto medio con rami, disegnati
  come nastri HDR; il lampo è anche una luce puntiforme dentro la nube.
- **Particelle sulla GPU** ("GPU particles"): strisce istanziate che il vertex shader sposta e riavvolge attorno alla
  camera; la CPU aggiorna solo quattro uniform.
- **Atmosfera analitica** ("atmospheric scattering", "dynamic lighting"): gradiente zenit-orizzonte, alone del sole,
  prospettiva aerea; la palette dipende dall'elevazione del sole e dal tempo.
- **Vento** ("wind simulation"): un solo vettore sposta le nubi, orienta le onde e la schiuma, inclina la pioggia e le
  colonne di pioggia, muove la sabbia.
- **GSAP + ScrollTrigger + Lenis** (nucleo `vol3`): timeline 0..1 dallo scroll, scorrimento morbido, transizione dei
  preset della console.
- **HTML per testo e interfaccia**: titoli, strumenti, navigazione e console sono DOM vero (leggibile, accessibile,
  presente anche senza WebGL).

## Architettura

```
index.html            struttura, testi, fasce, console (form con sei range), nota di concept
style.css             sistema visivo, fasce, schede [data-copy], console, loader, senza WebGL, reduced-motion
main.js               createApp del nucleo vol3: loader, stage, build, fallback
js/params.js          i parametri W: preset lungo lo scroll (presetTrack), preset della console, mix scroll ↔ utente
js/look.js            W → palette: sole, zenit, orizzonte, alone, aria, ambiente, mare, foschia, esposizione
js/camera.js          chiavi della camera (CameraRig del nucleo), varianti per telefono in verticale
js/noise.js           volume di rumore 3D (WebGL3DRenderTarget), rigenerato al ripristino del contesto
js/lightning.js       fulmini: dove cadono, canale e rami, inviluppo del lampo, limite di frequenza
js/particles.js       pioggia e corrente radente (spruzzi sul mare, sabbia sul deserto)
js/scene.js           passate, uniform condivisi, ciclo per frame, qualità adattiva, window.__exp.debug
js/ui.js              navigazione sinottica, strumenti, console, finale, pagina senza WebGL
js/loader.js          vortice del loader (canvas 2D)
js/shaders/*.glsl.js  noise, atmosphere (atmosfera + campo delle nubi), sky, surface, composite (+ finale, nastri)
```

**Passate per frame**

1. **Cielo** (risoluzione ridotta: 0,50 / 0,42 / 0,35 dello stage secondo il livello di qualità). Raymarching delle
   nubi nello strato [base, cima] in due tempi: *nodi* a passo quadratico (fitti vicino, radi lontano) dove si
   controlla soltanto se c'è nube, e *campioni fini* nei tratti che la toccano (fino a 3–4 per tratto e 18–40 per
   raggio; l'ingresso nella nube si cerca per bisezione). Ogni campione fine ha il suo cammino verso il sole (3–4
   letture), legge di Beer con termine di scattering multiplo e "powder", integrazione che conserva l'energia, due
   lampi come luci puntiformi, prospettiva aerea. I nodi sono sfasati per pixel con una piastrella 3×3. Poi aurora
   (tende analitiche su una pila di quote, allargate secondo l'impronta del pixel e del passo di quota: niente
   righe) e colonne di pioggia sotto la base. Uscita: rgb = luce, a = trasmittanza.
2. **Filtro del cielo** 3×3 alla stessa risoluzione: media esattamente le nove fasi della piastrella.
3. **Superficie** (0,80 / 0,60 / 0,50): raymarching del campo d'altezza; acqua (Fresnel, riflesso dell'atmosfera e
   del target del cielo, riflesso del sole, luce nelle creste, schiuma a chiazze, ombre delle nubi) e sabbia
   (increspature, ombra propria delle dune, retroriflessione, velo radente). Numero di ottave e dettaglio scendono
   con l'impronta del pixel. Ogni texel lancia 2–3 raggi uno sopra l'altro: il secondo riparte da dove il primo ha
   toccato e si calcola un secondo colore solo se scavalca una cresta.
4. **Antialiasing della superficie** alla stessa risoluzione (ricerca del bordo lungo la sua direzione, famiglia
   FXAA): ammorbidisce i profili delle onde e delle dune e la linea dell'orizzonte prima dell'ingrandimento.
5. **Composizione** a piena risoluzione nel target HDR: atmosfera + disco del sole + stelle + superficie + nubi + velo.
6. **Geometria additiva**: fulmini e particelle.
7. **Bloom** per soglia e **passata finale** del nucleo: esposizione (con un "diaframma" che si chiude quando il sole
   è in quadro), vignettatura, tone mapping ACES, dominante calda nel finale, grana.

**Perché due tempi nelle nubi.** Una nube densa diventa opaca in poche decine di metri mentre i nodi distano
centinaia di metri: con un solo campione per tratto il colore dipendeva da dove cadeva quel campione, e lo
sfasamento per pixel trasformava i gradoni in un retino leggibile a scala 1. Con i campioni fini la varianza è
tolta alla fonte: il fotogramma singolo è continuo, senza accumulo nel tempo.

**Profilo verticale delle nubi** (`cloudProfile` in `atmosphere.glsl.js`). Con molta copertura è quello di uno
strato (base piatta, cima che cala). Con poca copertura è una campana senza tratti piatti: fondo e cima di ogni
cumulo isolato li decide il rumore, non il taglio dello strato.

**Parametri** (`js/params.js`). `W` ha venti voci: i sei della console (`wind`, `cloud`, `precip`, `turb`, `light`,
`elec`) più direzione del vento, azimut del sole, intensità della cella, vorticità, raggio dell'occhio, polvere,
aurora, altezza del mare, superficie acqua ↔ sabbia, base e cima dello strato, sviluppo verticale, spessore ottico,
velo. Lo scroll li interpola tra 22 preset: sono funzione pura di `p`, quindi `window.__exp.seek(p)` riporta la scena
allo stato di `p` (nubi e mare restano vivi nel tempo). La console scrive sugli stessi sei:
`W = mix(scroll, utente, consoleAttiva)`.

**Mappa meteo** (`weather()` in `atmosphere.glsl.js`): copertura di fondo, cella temporalesca circolare, vortice con
occhio, muro dell'occhio e due bracci a spirale logaritmica; nel vortice il dominio del rumore viene ruotato secondo
il logaritmo della distanza dal centro, così le strutture seguono i bracci.

**Qualità adattiva.** Oltre alla risoluzione dinamica dello stage (nucleo), il cielo ha due leve proprie: scala del
target (fino a 0,56× di quella di partenza) e numero di passi (uniform `uSteps`, senza ricompilare).

**API di prova** (`window.__exp.debug`): `params`, `scroll`, `all`, `console`, `lightning`, `quality`, `look`,
`strike(near, hold)`, `release()`, `altitude(p)`, `profile(n)`.

## Interazione distintiva: la console meteorologica

Sei `input type="range"` etichettati (vento, densità delle nuvole, precipitazioni, turbolenza, illuminazione
atmosferica, attività elettrica), due preset ("Calma", "Tempesta") con transizione morbida di 1,8 s, e "Restituisci
allo scroll". Si apre dalla sua battuta ("Apri la console") e dal tasto sempre presente nella fascia in alto, in
qualunque punto del racconto: si può scatenare un temporale sopra l'aurora o schiarire il vortice. Toccando un cursore
i sei valori partono da quelli dello scroll in quel punto, quindi cambia solo ciò che si tocca. Con la console attiva
il mare segue il vento e lo sviluppo delle nubi segue la loro densità. Chiudendo il pannello e cambiando battuta i
comandi tornano allo scroll. Una riga dichiara: "Simulazione creativa, non una previsione".

Verifica automatica: `scripts/actions/tempesta.mjs` (cursori → parametri della scena, preset, rilascio, Esc, striscia
sinottica, finale).

## Mobile

- Camera: ogni chiave ha una variante `m` per il telefono in verticale (più cielo, orizzonte più basso, campo più largo).
- Fascia in basso su due righe: strumenti sopra, sei glifi sotto a tutta larghezza (bersagli da 50 px).
- Console: pannello dal basso a due colonne, usabile con una mano (cursori alti 44 px, preset 46 px); in orizzontale
  diventa una colonna a destra che scorre al suo interno.
- Qualità: sul telefono il nucleo sceglie il livello basso (cielo a 0,35, meno passi, meno particelle); lo sguardo
  col puntatore è disattivato.
- Verificato in emulazione 390×844 e 844×390: nessuno scroll orizzontale.

## Accessibilità

- Tutto il testo è HTML: un solo `h1`, un `h2` per battuta, canvas decorativo.
- Console: `form` con `label` per ogni range e `output` del valore; il tasto ha `aria-expanded` e `aria-controls`;
  il pannello chiuso è `inert`; Esc chiude e riporta il fuoco al tasto (verificato da `check`).
- Navigazione: pulsanti veri con `aria-current` sulla battuta attiva; fuoco visibile.
- `prefers-reduced-motion`: `stage.motion` 0,25 (nubi e mare quasi fermi), niente scosse di camera, niente grana
  animata, i fulmini non vengono disegnati e restano solo bagliori lenti dentro la nube (verificato: nastri non visibili).
- Sicurezza visiva: tra due scariche passano almeno 0,45 s (mai più di tre lampi al secondo); inviluppo a un solo picco.
- Senza WebGL: pagina editoriale con tutti i testi, il marchio e la navigazione (35 testi visibili nel controllo).
- Contrasto del testo sulla scena: affidato a un velo scuro in basso; **non misurato** fotogramma per fotogramma.

## Performance misurate

Misure di `scripts/vol3.mjs perf` (scroll reale con la rotella) su Chromium headless con **GPU software
(SwiftShader)**, su una macchina a 4 core con altri siti della collezione in lavorazione in parallelo: carico medio
5,75 all'inizio della misura desktop e 2,7 all'inizio di quella mobile. I valori assoluti sono molto pessimistici e
non rappresentano una GPU reale: **nessuna misura su hardware reale è stata fatta**.

| Misura | Desktop 1440×900 | Mobile 390×844 |
|---|---|---|
| Livello di qualità scelto | mid | low |
| fps medi | 8,1 | 28,6 |
| Tempo di frame p50 / p95 / p99 (ms) | 116,7 / 183,4 / 266,7 | 33,3 / 50 / 50,1 |
| Scala dello stage inizio → fine | 0,8 → 0,55 | 0,8 → 0,75 |
| Pixel renderizzati a fine misura | 792×495 | 292×633 |
| Caricamento (ms) | 3262 | 1445 |
| LCP (ms) | 4496 | 2864 |
| CLS | 0,0049 | 0,0009 |
| INP di un click (ms) | 160 | 72 |
| Draw call / programmi / texture | 13 / 12 / 13 | 11 / 12 / 11 |
| Heap JS (MB) | 10 | 10 |
| Risorse trasferite (KB) | 1108 | 1108 |
| Errori in console | 0 | 0 |

Tempo per passata (`window.__exp.debug.profile()`, SwiftShader, stage a 0,55 = 792×495, livello mid, carico medio
tra 2,3 e 2,9): cielo 61–125 ms (il massimo sul vortice visto dall'alto), superficie con il suo antialiasing
19–66 ms (il massimo sulle dune; 49 ms nell'hero), composizione 7–8 ms, bloom e finale 16–24 ms.

**Costo delle correzioni di resa.** Prima dei campioni fini nelle nubi e dei raggi in più sulla superficie la
stessa misura dava 10,8 fps su desktop e 29,7 su mobile, con il cielo a 34–79 ms e la superficie a 19–45 ms. Nel
confronto diretto sulle otto battute (raymarching precedente contro quello attuale, stessa scala) il cielo costa
sulla GPU software tra 1,4 e 2,1 volte tanto. È il prezzo di nubi continue nel fotogramma singolo (niente retino a
scala 1); i valori sono indicativi, perché il carico della macchina cambiava da una misura all'altra e non esiste
un confronto su GPU reale.

## Avvio locale e deploy

```bash
node scripts/sync-shared.mjs tempesta          # rigenera sites/tempesta/_shared/ (mai a mano)
python3 -m http.server 8080 -d sites/tempesta  # poi http://localhost:8080/
```

Parametri utili in URL: `?scale=0.6` (scala fissa), `?q=low|mid|high` (livello di qualità), `?nowebgl` (pagina senza WebGL).

Netlify: base directory `sites/tempesta`, nessun comando di build, `publish = "."` (vedi `netlify.toml`). La cartella
è pubblicabile da sola.

Verifiche:

```bash
NODE_PATH=$(npm root -g) node scripts/test-sites.mjs --only=tempesta
NODE_PATH=$(npm root -g) node scripts/vol3.mjs shots --site=tempesta --vp=desktop,mobile --query="scale=0.6"
NODE_PATH=$(npm root -g) node scripts/vol3.mjs check --site=tempesta --actions=scripts/actions/tempesta.mjs
NODE_PATH=$(npm root -g) node scripts/vol3.mjs perf --site=tempesta
NODE_PATH=$(npm root -g) node scripts/vol3.mjs perf --site=tempesta --mobile
```

## Quality gate

Quindici criteri del §10 del prompt, voto da 1 a 10. **S** = valutazione soggettiva dell'autore sugli screenshot;
**M** = sostenuta da una misura o da un controllo automatico (indicato).

| Criterio | Voto | Tipo | Su cosa si basa |
|---|---|---|---|
| Originalità creativa | 8 | S | Un solo simulatore attraversato dallo scroll e comandabile; mare → duna come stessa superficie |
| Impatto della prima schermata | 7 | S | Cella temporalesca al tramonto con fulmine; la cella non ha ancora la forma a incudine di un cumulonembo |
| Qualità del rendering 3D | 7,5 | S | Nubi volumetriche con luce propria, continue anche a scala 1 (scatti ingranditi); vortice e aurora convincenti; morbide alle scale basse |
| Qualità dei materiali | 7 | S | Acqua e nubi buone; sabbia e schiuma più semplici |
| Fluidità delle animazioni | 6 | M | 8,1 fps desktop e 28,6 fps mobile su GPU software; nessuna misura su GPU reale |
| Qualità tipografica | 8 | S | Cormorant corsivo come cartello + Sofia Sans condensato per i dati; font locali |
| Coerenza narrativa | 8 | S | Ogni passaggio è un cambio di parametri, non un taglio |
| Innovazione delle interazioni | 8 | M | Console sugli stessi parametri dello scroll: 11 controlli sulla console in `scripts/actions/tempesta.mjs` superati |
| Usabilità | 8 | M | Navigazione sinottica, "Ricomincia", Esc, rilascio allo scroll: verificati da `check` |
| Accessibilità | 7 | M | Reduced-motion, senza WebGL, tastiera e `inert` verificati; contrasto non misurato, nessuna prova con screen reader |
| Esperienza mobile | 7 | M | Verticale e orizzontale senza overflow; solo in emulazione, nessun dispositivo reale |
| Performance | 5,5 | M | Tabella sopra; qualità adattiva su tre leve; il cielo è la passata più cara (massimo sul vortice) e sulla GPU software costa più di prima delle correzioni di resa |
| Stabilità tecnica | 9 | M | `test-sites` PASS, `check` tutto superato (perdita e ripristino del contesto inclusi), 0 errori in console |
| Memorabilità del brand | 7,5 | S | Marchio a isobare, claim, vortice come immagine guida |
| Differenziazione rispetto agli altri quattro | 8 | S | Unico sito fatto solo di atmosfera (nessun oggetto); gli altri quattro siti non sono stati esaminati dall'autore |

## Limiti noti

- **Nessuna prova su hardware reale**: tutte le misure e gli screenshot vengono da Chromium headless con SwiftShader.
  Safari e Firefox non sono stati provati.
- **Suono non realizzato** (era facoltativo): non c'è alcun tasto audio.
- Le nubi sono calcolate a risoluzione ridotta senza accumulo temporale: alle scale basse sono morbide. La
  continuità del fotogramma singolo è stata controllata sugli scatti a scala 1 (desktop profilo mid: hero, temporale
  e aurora ingranditi, console a grandezza naturale; desktop con `--hw`: hero e aurora ingranditi; mobile profilo
  low: hero e aurora ingranditi), non su una GPU reale.
- I cumuli isolati hanno il fondo quasi piatto (è la quota di condensazione): visti da lontano e di taglio possono
  leggersi come lenti. Nella battuta dell'aurora le poche nubi rimaste sono rese come veli sottili (`thick` 0,4).
- Superficie: i raggi in più tolgono gradini e perline dai profili delle creste fino a strisce di circa mezzo texel;
  dettagli ancora più sottili, alla scala minima (0,55), possono sfarfallare. Controllato su quattro fotogrammi del
  preset "Tempesta" a scala 0,55 e sugli scatti di `check`.
- I fulmini sono nastri additivi senza test di profondità: non vengono nascosti da una nube che sta davanti.
- Il "muro" della tempesta di sabbia è lo stesso strato di nubi tinto d'ocra: si legge più come foschia densa che
  come un fronte netto.
- Mare e dune non proiettano ombre sulle nubi e il mare non ha riflessi locali (solo cielo e nubi).
- La cella dell'hero è un cumulo imponente, non un cumulonembo con incudine.
- `window.__exp.debug` resta esposto in produzione (serve alle verifiche).
- In Chromium headless un elemento fisso del tutto opaco ancorato in basso faceva sparire una striscia in cima al
  canvas WebGL: le fasce e la console usano per questo un fondo al 99% di opacità (`--ink-bar`).
