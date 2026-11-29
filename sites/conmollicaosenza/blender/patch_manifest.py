# Aggiorna in main.js le misure del ritaglio dei fotogrammi (stampate da encode_seq.py).
import sys, json, re
meta = json.loads(sys.argv[1]); js = sys.argv[2]
s = open(js).read()
d, m = meta['d'], meta['m']
step = int(sys.argv[3]) if len(sys.argv) > 3 else 1
blk = ("const SEQ = {\n  n: 72, cut: 20, open: 26, wide: 54, step: " + str(step) + ",\n"
       f"  d: {{ W: {d['W']}, H: {d['H']}, x: {d['x']}, y: {d['y']}, w: {d['w']}, h: {d['h']} }},\n"
       f"  m: {{ W: {m['W']}, H: {m['H']}, x: {m['x']}, y: {m['y']}, w: {m['w']}, h: {m['h']} }},\n}};")
s2 = re.sub(r"const SEQ = (window\.__SEQ__ \|\| )?\{.*?\n\};", blk, s, count=1, flags=re.S)
assert s2 != s or blk in s
open(js, 'w').write(s2)
print('patched')
