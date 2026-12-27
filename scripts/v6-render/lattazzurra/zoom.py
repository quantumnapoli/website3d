import sys;from PIL import Image,ImageDraw
W=sys.argv[1]
a=Image.open(W+'/dl/latta/a.jpg').convert('RGB')
o=Image.new('RGB',(1600,1500))
o.paste(a.crop((570,450,970,850)).resize((800,800)),(0,0))
o.paste(a.crop((2020,1160,2420,1560)).resize((800,800)),(800,0))
o.paste(a.crop((640,760,1300,1240)).resize((1100,700+100)),(200,750))
o.save(W+'/v3.jpg')
