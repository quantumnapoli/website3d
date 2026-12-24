# immagini ferme e copertina: composizione dei fotogrammi finali sul paesaggio
import subprocess,sys,os; from PIL import Image
D=sys.argv[1]+'/media'; os.makedirs('comp',exist_ok=True)
def c(src,st,out,q=84):
    if not os.path.exists(f'fin/{src}.png'): print('manca',src); return None
    t=f'comp/{out}.png'; subprocess.run([sys.executable,'-I','comp.py',f'fin/{src}',st,t],check=True); im=Image.open(t).convert('RGB'); im.save(f'{D}/{out}.webp',quality=q,method=5); print(out,os.path.getsize(f'{D}/{out}.webp')//1024,'KB'); return im
c('d/a017','primavera','hero'); c('m/a013','primavera','hero-p'); # il fotogramma 24 è ricalcolato solo nella zona del profilo: si parte dalla versione già ricomposta
os.makedirs('fin/r',exist_ok=True); Image.open(f'{D}/g/m024.webp').save('fin/r/m024.png'); open('fin/r/m024.json','w').write(open('fin/d/m024.json').read()); c('r/m024','primavera','spaccato')
for i,s in ((1,'estate'),(2,'autunno'),(3,'inverno')): c(f'd/s{i}',s,f'ferma-{s}')
im=Image.open('comp/hero.png'); im.crop((0,0,1376,860)).resize((1200,750),Image.LANCZOS).save(f'{D}/thumb.jpg',quality=86)
