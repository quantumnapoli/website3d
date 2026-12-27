# CORSIA, trolley da cabina

Marchio di fantasia. Rifatto da zero nella collezione Vol. 09 (`docs/COLLECTION-VOL9.md`, scheda 13).

## Prompt del committente (testuale, 27/12/2026)

> controlla gli ultimi 20 siti su netlify, cerca di capire se a parte assoumanoidi e humaniide, tutti gli altri se li puoi migliorare drasticamente, sono dei siti basic che mi metto vergogna di fare vedere... dai per favore rifall8 meglio tutto e 20

- **Settore** (`sector`): `travel`
- **Frase**: «Il trolley da cabina che giri con un dito.»

## Concept

Una corsia gialla dipinta per terra parte dal trolley e attraversa tutto il sito, da sinistra a destra, sempre alla stessa altezza.
Prima è vernice sul parquet, sui ciottoli e sulla moquette, poi diventa il nastro dei bagagli, la tavola delle tinte e la riga in cui si scrive l'email.
Il trolley ci rotola sopra e cambia modo di andare con il pavimento.
**Il gesto**: fai la valigia. Ventiquattro cose passano sul nastro, le trascini dentro e la valigia si chiude davvero.

| Sezione | Cosa succede |
|---|---|
| Cima | il trolley entra rotolando e scopre il titolo; si gira a 360° con mouse, dito o frecce; con lo scroll rimpicciolisce e parte |
| Strada | casa, vicolo, binario, aeroporto, cappelliera, albergo in un'unica striscia. Il trolley balla sui ciottoli e va da solo sul liscio; puoi spingerlo |
| Ruote, maniglia | due soste gialle fra un ambiente e l'altro: la corsia si alza e riempie lo schermo |
| Valigia | ventiquattro oggetti da trascinare o toccare, che si fanno posto fra loro; spazio e peso contati a occhio; «Fai tu» la riempie da sola, poi si chiude con il video |
| Tinte | cinque tinte prese dalle foto della strada; il trolley si gira mentre cambia colore, con un taglio netto |
| Domande, avviso | le risposte stanno accanto alle domande; nel modulo il trolley è già della tinta scelta, e se invii parte |

## Come è fatto

- `main.js`: la striscia, il trolley, le tinte, il modulo. `valigia.js`: il gioco. `oggetti.js`: le ventiquattro cose. `suono.js`: rotolio, tonfi e cerniera in sola sintesi WebAudio, spenti finché non li accendi.
- Motore: `shared/engine/film/` (sequenze di fotogrammi e quadri WebGL2). Niente Three.js. Due soli canvas WebGL.
- La pagina scorre in verticale e la striscia si muove in orizzontale. Con il movimento ridotto le sezioni stanno una sotto l'altra e il gioco resta.
- Le tinte non sono foto diverse: si divide ogni fotogramma per il suo fondo vuoto (`media/fondo.webp`), così luci e ombre restano vere e cambia solo il colore.
- Tastiera: le frecce girano il trolley, passano da una cosa all'altra e da una tinta all'altra; Invio mette dentro o toglie.
- Carattere: Rethink Sans variabile (SIL OFL).
- Media: Muse Image 2.0 e Muse Video 2.0, elenco, job e file derivati in `media/MEDIA.md`. Crediti: 22,50.

## Scelte diverse dalla scheda

- **Un altro ordine.** Ruote, maniglia e cappelliera stanno dentro la strada, dove servono: le ruote dopo i ciottoli, la maniglia dopo il binario, la cappelliera dopo l'aeroporto. La valigia viene dopo l'albergo e resta il momento centrale.
- **Il giallo è `#FEC107`**, quello del video, e non `#FFC21A`: così pagina e filmato combaciano.
- **La valigia nel gioco finisce diversa da `piena.webp`.** Quando si chiude, ogni cosa scivola al posto che ha nel primo fotogramma del video e solo allora parte il filmato.
- **Sul telefono la valigia è girata in verticale**, con il nastro sotto il pollice.
- **Niente misure** in centimetri o litri del trolley: il marchio non esiste. Percentuale e chili nel gioco sono dichiarati «a occhio».

## Checklist

- [x] Regola dei tre secondi: prodotto grande e frase concreta nella prima schermata
- [x] 1440×900, 1920×1000, 844×390, 820×1180, 390×844, 375×667: schermate guardate, nessun errore in console, nessuno scroll orizzontale
- [x] Mouse, tocco (simulato) e tastiera; movimento ridotto; senza WebGL; senza JavaScript; rete lenta
- [x] Video in piano sequenza: nessun salto misurando le differenze fra i fotogrammi di `v-giro` e `v-chiude`
- [x] Nessun dato inventato spacciato per vero; `noindex`; il modulo è una prova e non invia nulla
- [ ] `scripts/test-sites.mjs`: nessun errore, ma segna FAIL perché cerca un canvas `#gl` e trigger di ScrollTrigger che questo motore non usa (succede anche a testadura)
- [ ] Fluidità su una scheda video vera: qui il browser disegna senza GPU
- [ ] Suono ascoltato con le orecchie: provati solo accensione e spegnimento
- [ ] Telefoni veri e Safari
