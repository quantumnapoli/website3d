// L'acqua dell'apertura. La vasca asciutta è un'immagine renderizzata; qui sopra lo shader mette rifrazione,
// assorbimento secondo la profondità (mappa a parte), caustiche, riflessi e le onde lasciate da puntatore e galleggianti.
const VS = `attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}`;
const FS = `precision highp float;
uniform sampler2D img,mappa;uniform vec2 ris,meta,off;uniform float t,pxm;uniform vec4 gocce[12];uniform vec4 omb[3];uniform vec2 rot[3];
vec2 h2(vec2 p){p=vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3)));return fract(sin(p)*43758.5453);}
float retino(vec2 p,float w){vec2 n=floor(p),f=fract(p);float a=8.,b=8.;for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 g=vec2(float(i),float(j)),o=h2(n+g);o=.5+.46*sin(w+6.2831*o);vec2 r=g+o-f;float d=dot(r,r);if(d<a){b=a;a=d;}else if(d<b)b=d;}return sqrt(b)-sqrt(a);}
vec2 onde(vec2 p){vec2 g=vec2(0.);float k=1.7,a=.021;vec2 q=p;for(int i=0;i<6;i++){float fi=float(i);float an=fi*2.39+.6;vec2 d=vec2(cos(an),sin(an));float ph=dot(q,d)*k+t*sqrt(k)*1.25;float c=cos(ph+1.2*sin(dot(q,d.yx)*k*.45+t*.5));g+=d*c*a*k;q+=d.yx*c*.09/k;k*=1.62;a*=.5;}return g;}
void main(){vec2 fc=gl_FragCoord.xy;vec2 m=(fc-ris*.5)/pxm+off;vec2 uv=m/meta/2.+.5;float z=texture2D(mappa,vec2(uv.x,uv.y)).r*2.;float ma=smoothstep(.02,.14,z);vec4 base=texture2D(img,uv);
 if(ma<=0.){gl_FragColor=vec4(base.rgb,1.);return;}
 vec2 n=onde(m);
 for(int i=0;i<12;i++){vec4 g=gocce[i];float e=t-g.z;if(g.w>0.&&e>0.&&e<3.2){vec2 d=m-g.xy;float r=length(d)+1e-4;float f=r-e*.95;float env=exp(-f*f*16.)*exp(-e*1.25)*g.w/(1.+r*.8);n+=d/r*cos(f*24.)*env*.42;}}
 vec2 u2=(m+n*z*.62)/meta/2.+.5;float z2=texture2D(mappa,u2).r*2.;if(z2<.05)u2=uv;else z=mix(z,z2,.7);
 vec3 c=texture2D(img,u2).rgb;
 vec2 pf=m+n*z*.62;float so=0.;
 for(int i=0;i<3;i++){vec4 o=omb[i];if(o.z>0.){vec2 d=pf-o.xy-vec2(.42,.27)*z;d=vec2(d.x*rot[i].x+d.y*rot[i].y,-d.x*rot[i].y+d.y*rot[i].x);if(o.w<0.){float r=length(d);so=max(so,(1.-smoothstep(.0,.13,abs(r-o.z*.74)-o.z*.2)));}else{vec2 q=abs(d)-vec2(o.z,o.w)+.12;so=max(so,1.-smoothstep(-.06,.16,length(max(q,0.))-.06));}}}
 vec2 pc=pf-vec2(.42,.27)*z+n*1.1;vec2 w=vec2(sin(pc.y*2.3+t*.7),cos(pc.x*2.1-t*.6))*.13;
 float a=retino((pc+w)*2.15,t*1.05),b=retino((pc-w.yx)*3.7+7.,t*1.35);
 float ca=pow(1.-smoothstep(0.,.36,a),2.4)*.95+pow(1.-smoothstep(0.,.4,b),2.2)*.45;
 float luce=smoothstep(.12,.5,dot(c,vec3(.333)));
 c*=mix(1.,.66,so);c*=.93+ca*.5*luce*smoothstep(.0,.5,z)*(1.-so*.85);
 c*=exp(-z*1.3*vec3(.6,.10,.045));
 c=mix(c,vec3(.10,.62,.74),.13*smoothstep(0.,1.4,z));
 vec3 N=normalize(vec3(-n*1.6,1.));vec3 L=normalize(vec3(-.5,-.33,.8));vec3 H=normalize(L+vec3(0.,0.,1.));
 float sp=pow(max(dot(N,H),0.),420.);float fr=.035+.35*pow(1.-N.z,1.3);
 c=mix(c,vec3(.80,.92,1.),fr);c+=sp*vec3(1.,.97,.9)*.75;
 c+=(1.-smoothstep(.1,.5,z))*.05;
 gl_FragColor=vec4(mix(base.rgb,c,ma),1.);}`;

export function creaAcqua(canvas, { img, mappa, metri, vasca, alto = false, dprMax = 1.5 }) {
  const gl = canvas.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'high-performance', preserveDrawingBuffer: location.hostname === '127.0.0.1' });
  if (!gl) return null;
  const sh = (ty, s) => { const o = gl.createShader(ty); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
  const pr = gl.createProgram();
  try { gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr); } catch (e) { return null; }
  gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.bindAttribLocation(pr, 0, 'a'); gl.vertexAttribPointer(gl.getAttribLocation(pr, 'a'), 2, gl.FLOAT, false, 0, 0);
  const U = (n) => gl.getUniformLocation(pr, n), u = Object.fromEntries(['img', 'mappa', 'ris', 'meta', 'off', 't', 'pxm', 'gocce', 'omb', 'rot'].map((n) => [n, U(n)]));
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  [img, mappa].forEach((im, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); });
  gl.uniform1i(u.img, 0); gl.uniform1i(u.mappa, 1);
  const G = new Float32Array(48), O = new Float32Array(12), Ro = new Float32Array(6); let gi = 0, W, H, pxm, dpr, scala = 1;
  const meta = [metri / 2, (metri * img.naturalHeight) / img.naturalWidth / 2]; gl.uniform2fv(u.meta, meta);
  const A = {
    oy: 0,
    misura() { const r = canvas.getBoundingClientRect(); W = canvas.clientWidth || r.width; H = canvas.clientHeight || r.height; dpr = Math.min(devicePixelRatio || 1, dprMax) * scala; canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr); pxm = Math.max(W / (2 * meta[0]), H / (2 * meta[1])); gl.viewport(0, 0, canvas.width, canvas.height); gl.uniform2f(u.ris, canvas.width, canvas.height); gl.uniform1f(u.pxm, pxm * dpr); A.oy = alto ? Math.max(0, meta[1] - H / 2 / pxm) : 0; gl.uniform2f(u.off, 0, A.oy); return pxm; },
    alleggerisci() { if (scala > 0.55) { scala *= 0.75; A.misura(); } },
    goccia(x, y, t, f = 1) { if (x < vasca[0] || x > vasca[1] || y < vasca[2] || y > vasca[3]) return; G.set([x, y, t, f], gi * 4); gi = (gi + 1) % 12; },
    zero() { O.fill(0); },
    ombra(i, x, y, a, b, r) { O.set([x, y, a, b], i * 4); Ro.set([Math.cos(r), Math.sin(r)], i * 2); },
    disegna(t) { gl.uniform1f(u.t, t); gl.uniform4fv(u.gocce, G); gl.uniform4fv(u.omb, O); gl.uniform2fv(u.rot, Ro); gl.drawArrays(gl.TRIANGLES, 0, 3); },
  };
  return A;
}
