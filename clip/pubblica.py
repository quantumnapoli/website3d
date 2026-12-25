# Pubblica clip/web su Netlify. uso: python3 clip/pubblica.py   (l'autenticazione la mette il proxy)
import json, subprocess, hashlib, os, time
A = 'https://api.netlify.com/api/v1'; D = os.path.dirname(os.path.abspath(__file__)); N = 'clip-prodotto-concept'
def c(*a): return json.loads(subprocess.run(['curl', '-s', *a], capture_output=True, text=True).stdout or '{}')
F = D + '/.sito.json'
if os.path.exists(F): s = json.load(open(F))
else:
    r = c('-X', 'POST', A + '/thebestitaly/sites', '-H', 'Content-Type: application/json', '-d', json.dumps({'name': N})); assert r.get('id'), r
    s = {'id': r['id'], 'url': r['ssl_url']}; json.dump(s, open(F, 'w'))
files = {'/' + f: hashlib.sha1(open(f'{D}/web/{f}', 'rb').read()).hexdigest() for f in sorted(os.listdir(D + '/web'))}
d = c('-X', 'POST', f"{A}/sites/{s['id']}/deploys", '-H', 'Content-Type: application/json', '-d', json.dumps({'files': files})); assert 'id' in d, d
for f, h in files.items():
    if h in d.get('required', []): c('-X', 'PUT', f"{A}/deploys/{d['id']}/files{f}", '-H', 'Content-Type: application/octet-stream', '--data-binary', f'@{D}/web{f}')
for _ in range(20):
    st = c(f"{A}/deploys/{d['id']}")['state']
    if st == 'ready': break
    time.sleep(2)
print(st, s['url'], len(files), 'file')
