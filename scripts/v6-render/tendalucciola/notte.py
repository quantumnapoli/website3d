# TENDALUCCIOLA: tenda scontornata e fotogramma di notte (stessa luce dello shader) per il finale e per il movimento ridotto
import cv2, sys, numpy as np
from PIL import Image
D, O = sys.argv[1], sys.argv[2]; S = 1.5; z = np.load(f'{D}/lav/piani.npz'); m = z['mt']; me = z['mezzo'].astype('float32'); bo = z['bosco'].astype('float32'); no = z['notte'].astype('float32')
y0, y1, x0, x1 = [int(v*S) for v in (176, 664, 405, 1200)]; k = np.dstack([z['mezzo'][..., 2::-1], m])[y0:y1, x0:x1]; Image.fromarray(k).save(f'{O}/tenda.webp', quality=80, method=6)
a = me[..., 3:]/255; l = ((bo*(1-a) + me[..., :3]*a)/255)**2.2; H, W = l.shape[:2]; v, u = np.mgrid[0:H, 0:W].astype('float32')/S
amb = l*np.array([.085, .05, .03]); d = np.hypot((u-812)/470, (v-560)/300); calda = l*np.array([.13, .5, .95])*(np.exp(-d*d*1.5)*.75)[..., None]
c = amb + calda; an = no[..., 3:]/255; c = c*(1-an) + (no[..., :3]/255)**2.2*an; rng = np.random.default_rng(3); luc = np.zeros((H, W), 'float32'); pt = np.zeros((H, W), 'float32')
for _ in range(46):
    x, y = rng.uniform(20, 1580), rng.uniform(640, 880) if rng.random() < .72 else rng.uniform(200, 600)
    if 430 < x < 1190 and y < 690: continue
    r = rng.uniform(26, 54); luc += np.exp(-((u-x)**2 + ((v-y)*1.25)**2)/(2*r*r)); pt += np.exp(-((u-x)**2 + (v-y)**2)/(2*1.7**2))*2.4 + np.exp(-((u-x)**2 + (v-y)**2)/(2*8**2))*.35
c = c + l*np.clip(luc, 0, 1.6)[..., None]*np.array([.2, .95, .62])*.85 + pt[..., None]*np.array([.12, .95, .72]); c = np.clip(c, 0, 1)**(1/2.2)*255
im = Image.fromarray(c.astype('uint8')[..., ::-1]); im.resize((2000, 1125), Image.LANCZOS).save(f'{O}/notte.webp', quality=66, method=6); im.save(f'{D}/lav/notte.jpg')
