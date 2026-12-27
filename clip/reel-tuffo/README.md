# Reel «Il tuffo» (Two Buttons, verticale, 19 secondi)

Sei siti di prodotto con marchi di fantasia (Attimo, Flash, Stecco, Lucciola, Girotondo, Ollie).

- **Frase**: un bottone, e sei dentro il sito.
- **Oggetto**: il bottone Two Buttons, che è anche la «o» del logo.
- **Trasformazione**: il bottone cade sulla parte tonda del prodotto (quadrante, obiettivo, cupola), fa clic e nel suo foro si apre il sito successivo; la camera ci si tuffa dentro.
- **Chiusura**: lo skate riempie lo schermo di blu, il blu si stringe e diventa il bottone blu; dopo il vuoto della musica i due bottoni si moltiplicano in sei, uno per sito, e tornano a essere le due «o».

## File

- `TwoButtons_Tuffo_9x16.mp4`: 1080×1920, 30 fps, -14 LUFS.
- `estrai.py <cartella clip> f`: fotogrammi delle clip, allungati sopra e sotto e senza le scritte dei siti (nel reel non ci sono testi, solo la chiusura).
- `index.html`: montaggio, ogni fotogramma è una funzione del tempo. `rendi.js` salva i fotogrammi, `fai.sh` li rende tutti e monta il video.
- `audio.py <brano.wav> musica.wav 0.014`: monta la musica. Serve un server locale sulla porta 8133 nella cartella.
- `logo.json`: tracciati del logo ufficiale, non ridisegnati.

Musica: «Energetic Percussive Commercial» di NisusPrideMusic, Envato, compatibile Claim Clear, licenza e5c54aad-8ac1-4a98-9585-8c1e81554416, progetto «Reel Two Buttons prodotti 2» (file originale non incluso nella repo).
