# grafica stampata sulla racchetta. quadro 30x30 cm, centro del piatto al centro
from PIL import Image, ImageDraw, ImageFont
import math
S=2400; k=S/300
P=lambda x,y:(S/2+x*k, S/2-y*k)
im=Image.new('RGBA',(S,S),(0,0,0,0)); d=ImageDraw.Draw(im)
BL=(24,84,222,255); GI=(214,234,28,255); BI=(244,247,250,255)
def fascia(a,b,w,c):
    (x0,y0),(x1,y1)=a,b; L=math.hypot(x1-x0,y1-y0); nx,ny=-(y1-y0)/L*w/2,(x1-x0)/L*w/2
    d.polygon([P(x0+nx,y0+ny),P(x1+nx,y1+ny),P(x1-nx,y1-ny),P(x0-nx,y0-ny)],fill=c)
fascia((-190,-34),(34,190),78,BL); fascia((-190,-88),(88,190),4,BI); fascia((-160,-120),(150,190),11,GI)
f=ImageFont.truetype('urb800.ttf',int(23*k)); t='Quattropareti'; w=d.textlength(t,font=f); d.text((S/2-w/2,P(0,-52)[1]),t,font=f,fill=BI); im.save('grafica.png')
