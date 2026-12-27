// Il latte che versa: un foglio liquido che scende (fronte), si stacca in alto (coda) o sale (livello).
// Forma con distanze morbide (capsule fuse), luce calcolata dal bordo: spessore, riflesso, ombra portata.
const VS = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}'
const FS = `precision highp float;
uniform vec2 R; uniform float T,F,B,S,O;
float hs(float n){return fract(sin(n*127.1+3.7)*43758.5453);}
float sm(float a,float b,float k){float h=clamp(.5+.5*(b-a)/k,0.,1.);return mix(b,a,h)-k*h*(1.-h);}
float cap(vec2 p,float x,float y0,float y1,float r){p.x-=x;p.y-=clamp(p.y,y0,y1);return length(p)-r;}
float dist(vec2 p){
  float A=R.x/R.y, d=p.y-F-.014*sin(p.x*5.+T*.9)-.01*sin(p.x*11.-T);
  float n=clamp(floor(A*8.),5.,13.);
  float m=smoothstep(-.35,.35,F);
  for(int i=0;i<13;i++){ float k=float(i); if(k>=n)break;
    float x=(k+.5+(hs(k)-.5)*.75)/n*A+.006*sin(T*.8+k), l=(.06+.42*hs(k+20.)*hs(k+41.)+.05*hs(k+7.))*m, r=.016+.030*hs(k+60.);
    d=sm(d,cap(p,x,-3.,F+l,r*.8),.09); d=sm(d,length((p-vec2(x,F+l))*vec2(1.,.86))-r*1.32,.03); }
  float e=B-p.y+O*(.016*sin(p.x*4.+T*1.4)+.010*sin(p.x*9.-T*1.9));
  if(S>.01) for(int i=0;i<13;i++){ float k=float(i); if(k>=n)break;
    float x=(k+.5+(hs(k+90.)-.5)*.8)/n*A, l=(.05+.42*hs(k+110.)*hs(k+130.))*S, r=.006+.018*hs(k+150.);
    e=sm(e,cap(p,x+.012*sin(p.y*7.+k),B-l,B+1.,r*smoothstep(B-l-.02,B,p.y)+.003),.07); }
  return max(d,e);
}
void main(){
  vec2 p=vec2(gl_FragCoord.x,R.y-gl_FragCoord.y)/R.y; float px=1.3/R.y, d=dist(p);
  if(d>.07){gl_FragColor=vec4(0.);return;}
  float ds=dist(p-vec2(-.006,.026)); float om=.26*(1.-smoothstep(-.02,.05,ds));
  float a=1.-smoothstep(-px,px,d);
  vec2 e=vec2(.004,0.); vec2 g=vec2(dist(p+e)-dist(p-e),dist(p+e.yx)-dist(p-e.yx))/.008;
  float w=.052, t=clamp(-d/w,0.,1.), c=1.-t; float nz=sqrt(max(0.,1.-c*c*.96));
  vec3 n=normalize(vec3(g*c,nz+.12)); 
  float fo=sin(p.x*17.+sin(p.y*3.-T*.4)*1.2)*.5+.5; n.x+=(fo-.5)*.10*smoothstep(0.,.5,t)*smoothstep(1.3,.2,F);
  vec3 L=normalize(vec3(-.45,-.62,.72)); float di=dot(n,L)*.5+.5;
  vec3 col=mix(vec3(.72,.70,.74),vec3(.992,.988,.98),smoothstep(.34,.80,di));
  float sp=pow(max(dot(reflect(-L,n),vec3(0.,0.,1.)),0.),46.); col+=sp*.35*c;
  col+=vec3(.05,.0,-.02)*c*(1.-di); col=min(col,vec3(1.));
  float al=a+om*(1.-a); gl_FragColor=vec4(mix(vec3(.20,.03,.01)*om*(1.-a),col,a)*1., al); if(a<.999) gl_FragColor.rgb=col*a+vec3(.20,.03,.01)*om*(1.-a);
}`
export function latte (cv) {
  const gl = cv.getContext('webgl', { premultipliedAlpha: true, alpha: true, antialias: false }); if (!gl) return null
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) console.warn(gl.getShaderInfoLog(o)); return o }
  const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return null
  gl.useProgram(pr); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  gl.enableVertexAttribArray(0); gl.bindAttribLocation(pr, 0, 'p'); gl.vertexAttribPointer(gl.getAttribLocation(pr, 'p'), 2, gl.FLOAT, false, 0, 0)
  const u = {}; for (const k of 'RTFBSO') u[k] = gl.getUniformLocation(pr, k)
  let vis = false
  const misura = () => { const s = Math.min(devicePixelRatio || 1, 1.25) * (innerWidth > 1500 ? .8 : 1); cv.width = Math.round(innerWidth * s); cv.height = Math.round(innerHeight * s); gl.viewport(0, 0, cv.width, cv.height) }
  misura(); addEventListener('resize', misura)
  return {
    disegna (t, s) { // s: null oppure {F,B,S,O}
      if (!s) { if (vis) { cv.style.display = 'none'; vis = false } return }
      if (!vis) { cv.style.display = 'block'; vis = true }
      gl.uniform2f(u.R, cv.width, cv.height); gl.uniform1f(u.T, t); gl.uniform1f(u.F, s.F); gl.uniform1f(u.B, s.B); gl.uniform1f(u.S, s.S); gl.uniform1f(u.O, s.O); gl.drawArrays(gl.TRIANGLES, 0, 3)
    }
  }
}
