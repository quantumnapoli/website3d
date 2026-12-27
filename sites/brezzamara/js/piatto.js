// Il liquido visto dall'alto in un vetro tondo: tre essenze che si sciolgono una nell'altra. Un quad e uno shader.
const FRAG = `precision mediump float; uniform vec2 uR; uniform float uT,uQ,uSci,uScu,uTor; uniform vec3 uA,uB,uC,uP,uSf;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float f3(vec2 p){return n(p)*.55+n(p*2.03+7.)*.3+n(p*4.1+3.)*.15;}
void main(){ vec2 p=(gl_FragCoord.xy*2.-uR)/min(uR.x,uR.y); float r=length(p);
 float gira=uQ*2.6*(1.15-r)+uT*.05; float c=cos(gira),s=sin(gira); vec2 q=mat2(c,-s,s,c)*p;
 vec2 w=vec2(f3(q*1.7+uT*.06),f3(q*1.7+9.-uT*.05))-.5; q+=w*(.35+uQ*.95);
 vec3 d=vec3(length(q-vec2(-.42,.30)),length(q-vec2(.44,.22)),length(q-vec2(-.02,-.46)));
 vec3 k=exp(-d*d*mix(9.,3.2,clamp(uQ,0.,1.)))*(.25+uP*2.2); float tot=k.x+k.y+k.z;
 vec3 tinta=(uA*k.x+uB*k.y+uC*k.z)/max(tot,.001); float dens=clamp(tot*1.5,0.,1.);
 vec3 unito=(uA*uP.x*1.2+uB*uP.y*.5+uC*uP.z)/(uP.x*1.2+uP.y*.5+uP.z); unito=mix(unito,vec3(.93,.60,.22),.6);
 vec3 chiaro=vec3(.95,.93,.86); vec3 col=mix(chiaro,tinta,dens*.92); col*=1.-.16*smoothstep(.45,.8,f3(q*3.4)); col=mix(col,unito,uSci);
 col*=mix(vec3(1.),vec3(.50,.36,.25),uScu); col*=1.+(f3(q*5.+uT*.1)-.5)*.75*uTor;
 float ca=pow(1.-abs(f3(p*2.4+w+uT*.09)*2.-1.),6.); col+=ca*.10*(1.-uScu)*vec3(1.,.95,.82);
 float bordo=smoothstep(.80,.93,r); col=mix(col,col*.62,bordo*.75); vec2 L=normalize(vec2(-.6,.8)); float lu=dot(normalize(p+.0001),L);
 float anello=smoothstep(.925,.94,r)*(1.-smoothstep(.975,.99,r)); col=mix(col,mix(uSf,vec3(1.),.35+.45*max(lu,0.)),anello*.75);
 col+=smoothstep(.012,.0,abs(r-.955))*pow(max(lu,0.),5.)*.9; col+=smoothstep(.02,.0,abs(r-.90))*pow(max(-lu,0.),4.)*.45;
 col+=exp(-pow(length((p-vec2(-.42,.55))*vec2(1.,2.3)),2.)*16.)*.22;
 float a=1.-smoothstep(.985,.998,r); gl_FragColor=vec4(col*a,a); }`;
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
export function creaPiatto(canvas, { sfondo = '#eef5f2', colori = ['#f0c02e', '#2c8c96', '#86461d'] } = {}) {
  const gl = canvas.getContext('webgl', { alpha: true, antialias: false, premultipliedAlpha: true }); if (!gl) return null;
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(o)); return o; };
  const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}')); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(pr); gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.bindAttribLocation(pr, 0, 'p'); gl.vertexAttribPointer(gl.getAttribLocation(pr, 'p'), 2, gl.FLOAT, false, 0, 0);
  const u = (k) => gl.getUniformLocation(pr, k), U = Object.fromEntries(['uR', 'uT', 'uQ', 'uSci', 'uScu', 'uTor', 'uA', 'uB', 'uC', 'uP', 'uSf'].map((k) => [k, u(k)]));
  gl.uniform3fv(U.uA, rgb(colori[0])); gl.uniform3fv(U.uB, rgb(colori[1])); gl.uniform3fv(U.uC, rgb(colori[2])); gl.uniform3fv(U.uSf, rgb(sfondo));
  const stato = { q: 0, sciolto: 0, scuro: 0, torbido: 0, pesi: [.33, .33, .33] };
  let visto = false; new IntersectionObserver((e) => { visto = e[0].isIntersecting; }, { rootMargin: '60px' }).observe(canvas);
  return { stato, disegna(t) {
    if (!visto || document.hidden) return; const k = Math.min(devicePixelRatio || 1, 1.25), w = Math.round(canvas.clientWidth * k); if (!w) return;
    if (canvas.width !== w) { canvas.width = canvas.height = w; gl.viewport(0, 0, w, w); gl.uniform2f(U.uR, w, w); }
    gl.uniform1f(U.uT, t); gl.uniform1f(U.uQ, stato.q); gl.uniform1f(U.uSci, stato.sciolto); gl.uniform1f(U.uScu, stato.scuro); gl.uniform1f(U.uTor, stato.torbido); gl.uniform3fv(U.uP, stato.pesi); gl.drawArrays(gl.TRIANGLES, 0, 3);
  } };
}
