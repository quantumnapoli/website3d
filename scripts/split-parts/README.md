# Scomposizione di un soggetto generato in corpo + parti

Usato per `sites/twobuttons-lab/12-koi-rosse/`. Parte da PNG trasparenti (Nano Banana 3, `background: transparent`),
soggetto dritto e orizzontale con la testa a destra.

- `split.py`: stima il profilo liscio del corpo (polinomio che scarta via via i punti che sporgono) e restituisce come
  parti le zone che sporgono dal profilo, con il lato (sopra/sotto).
- `export.py <cartella degli script> <cartella di uscita> <cartella dei PNG k0..k4>`: per ogni soggetto scrive
  `<nome>-body.webp`, l'atlante `<nome>-fins.webp`, `<nome>-still.webp` e `koi.json` (rettangolo, perno d'attacco e
  posizione nell'atlante di ogni parte, in coordinate 0..1 dell'immagine intera).

Richiede `numpy`, `Pillow`, `scipy`. I nomi delle varietà sono in testa a `export.py`.
