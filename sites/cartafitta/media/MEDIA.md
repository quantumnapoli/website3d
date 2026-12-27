# Cartafitta · foto e video (Vol. 09)

Muse Image 2.0 (2736×1536) e Muse Video 2.0 (720p, 24 fps). Ogni foto ha `<nome>.webp` (2200 px) e `<nome>-p.webp` (1200 px, telefono).
Crediti spesi: **19,5** (14 foto = 3,5; 2 video da 8 s = 16).

| file | cosa mostra | job_id | allineato a | note per chi impagina |
|---|---|---|---|---|
| `kv` | quaderno blu cucito a vista su pesca | `39324470-4865-4f08-91d9-82755f01fdd6` | base | libro x 40-86, y 22-74; vuoto a sinistra, x 0-35 |
| `kvp` | lo stesso in verticale | `b4250a6b-51b1-4c5f-b524-a93abc97f038` | no | vuoto y 0-48 |
| `ago` | ago e filo lime sul fascicolo | `de435213-457f-4a37-94a3-088765eee970` | base | partenza di `cucitura/` |
| `bianco` | quaderno frontale, copertina bianca | `f1a026de-44bf-4d22-bbda-eb0b645bb683` | no | misure sotto |
| `marmo` | carta marmorizzata blu, pesca, lime | `2370034a-dac5-4f2b-a303-bf8bf3e0d9c0` | no | 1700 px di larghezza: il dettaglio fitto pesa |
| `pettine` | mani, pettine e vasca | `b22f965e-ec1d-4d07-8368-5d717fa2e136` | no | |
| `strumenti` | attrezzi visti dall'alto su blu | `bf78dfe6-0a33-49c4-aff3-6c038384518d` | no | vuoto x 70-100; fondo `#2543A1` |
| `carte` | pila di fogli colorati su lime | `7edca095-8ec6-438c-b683-7e3eb22557de` | no | vuoto in alto, y 0-20 |
| `restauro` | libro rovinato su lime | `af23a6f7-6d40-4905-b397-33f5fc70f36f` | base | fondo `#B2CE34` circa |
| `restauro-dopo` | lo stesso libro restaurato | `de6cd61b-6826-4a0c-a9d5-dd45fe380da4` | `restauro` | coincide la copertina; dorso e taglio cambiano perché sono riparati. Va bene per un confronto a tendina |
| `scatole` | scatole su misura, fondo inchiostro | `98e622df-ea0f-4aff-90f2-de0251d8f3b2` | no | vuoto x 0-35, `#030A1A` |
| `banco` | il legatore al telaio | `31b64eb2-48ed-4174-880d-839d729eae67` | no | persona di fantasia |
| `scaffale` | libri in tela sugli scaffali | `0f4c1e04-bf2c-4072-91c4-9ed29e780681` | no | piena, senza vuoto |
| `ventaglio/` | 96 fotogrammi: il libro si apre e le pagine scorrono a ventaglio | `c6d9d98e-3555-4aab-85ed-c80427519efe` | 000 = `kv` | al centro le pagine escono in alto dal quadro. Finisce aperto, x 5-90. Telefono: 16:9 intero |
| `cucitura/` | 120 fotogrammi: l'ago entra, il filo tira, nasce il punto | `1fa4b28a-f3a3-4605-8b62-7e16810e1a8a` | 000 = `ago` | telefono: ritaglio 3:4 sull'ago |
| `thumb.jpg` | quaderno blu, 900×1125 | da `kvp` | | |

## Dove applicare la carta marmorizzata su `bianco`
Angoli della parte bianca, in px sull'originale 2736×1536 e in percentuale (validi per ogni misura):

| angolo | px | % |
|---|---|---|
| alto sinistra | 1016,7 · 131,3 | 37,16 · 8,55 |
| alto destra | 1878,6 · 132,5 | 68,66 · 8,63 |
| basso destra | 1880,4 · 1414,8 | 68,73 · 92,11 |
| basso sinistra | 1012,9 · 1415,3 | 37,02 · 92,14 |

Rapporto larghezza/altezza 0,671. È quasi un rettangolo perfetto: basta un riquadro; per la precisione al pixel usare i quattro angoli.
In moltiplicazione (`multiply`) restano visibili le ombre della copertina. A sinistra c'è il dorso in tela blu con cucitura lime, da lasciare scoperto.

Pesca del fondo: `#FFB888` in alto, da `#FEBD90` a sinistra a `#FFA874` in alto a destra (luce radente): sfumare i bordi se la pagina è `#FFB08A` piatto.
Foto e fotogrammi hanno proporzioni appena diverse (1,781 e 1,778): metterli tutti e due in `object-fit: cover` centrato nello stesso riquadro. Allineati in alto scivolano di circa 2 px.
Primo fotogramma sulla foto: `ventaglio` circa 0,5 px, `cucitura` circa 1 px (fino a 5 in un angolo).
Il ventaglio è uscito a 12 fotogrammi al secondo reali: tolti i doppioni, ne restano 96. In alcuni passaggi le pagine corrono: dargli molto scroll.
In `cucitura`, circa dal 65 all'85, un capo di filo compare da sotto il libro prima di diventare la terza catenella: farlo scorrere senza fermarsi lì.

## File derivati (nessuna generazione nuova)
| file | cosa | da |
|---|---|---|
| `carte-bianca` | la pila ricolorata di bianco, con le ombre della foto | `carte`: fogli riconosciuti per colore e ordine, luce normalizzata foglio per foglio |
| `carte-maschere.webp` | nove maschere impilate (tre riquadri RGB): gialla, rossa, verde / celeste, lilla, arancio / bianca, blu, lime | `carte` |
| `dorso-cucito-*`, `dorso-liscio-*` | striscia di dorso con e senza filo, 144 × 1320, dieci punti uguali | tela e filo di `bianco`, ritinti in sette tele |
| `tela-*` | toppa del dorso per la foto `bianco` a 2200 px: x 688, y 100, 129 × 1046 | `bianco` |

Tele: blu, rossa, lime, ocra, acqua, pesca, bianca.
