# foglio.py <render> <ui> <uscita.png> <colonne>: unisce prova e interfaccia in un foglio di provini
import glob, os, sys
from PIL import Image
a, u, o, n = sys.argv[1:5]; n = int(n); F = sorted(glob.glob(a + '/*.png')); w = Image.new('RGB', (n * 340, -(-len(F) // n) * 192))
for i, f in enumerate(F):
    x = Image.open(f).convert('RGB'); y = Image.open(u + '/' + os.path.basename(f)).convert('RGBA').resize(x.size, Image.LANCZOS); x.paste(y, (0, 0), y); w.paste(x.resize((336, 189)), ((i % n) * 340, (i // n) * 192))
w.save(o)
