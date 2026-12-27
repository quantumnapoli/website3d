import sys,numpy as np,cv2,onnxruntime as ort
W=sys.argv[1]
def isnet(im):
    s=ort.InferenceSession('/tmp/claude-0/s/628897985262/scratchpad/v6/criniera/mod/isnet.onnx',providers=['CPUExecutionProvider'])
    x=cv2.resize(im,(1024,1024),interpolation=cv2.INTER_AREA)[:,:,::-1].astype(np.float32)/255-.5
    o=s.run(None,{s.get_inputs()[0].name:x.transpose(2,0,1)[None]})[0][0,0]
    o=(o-o.min())/(o.max()-o.min()); return cv2.resize(o,(im.shape[1],im.shape[0]),interpolation=cv2.INTER_CUBIC).clip(0,1)
for k,w in(('f1',3000),('f3',2400)):
    im=cv2.imread(f'{W}/{k}/a.jpg'); im=cv2.resize(im,(w,round(im.shape[0]*w/im.shape[1])),interpolation=cv2.INTER_AREA)
    cv2.imwrite(f'{W}/{k}/w.png',im); a=isnet(im); cv2.imwrite(f'{W}/{k}/a0.png',(a*255).astype('u1'))
    c=im*a[...,None]+np.array([140,60,255.])*(1-a[...,None]); cv2.imwrite(f'{W}/{k}/c0.jpg',cv2.resize(c.astype('u1'),(1200,round(1200*im.shape[0]/w))))
