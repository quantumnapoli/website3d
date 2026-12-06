/* 150 · Liquid Particle Hero
 * La scultura è una foto su fondo uniforme. Sotto ogni suo pixel vive un granello (particella) simulato sulla GPU.
 * A riposo si vede la foto vera; dove passa il cursore la foto si scioglie, i granelli vengono spinti, fatti girare
 * e trascinati da una scia liquida, poi una molla morbida li riporta a casa e la foto riappare.
 *
 * Passaggi per fotogramma (WebGL2, nessuna libreria):
 *   1. scia    : campo di velocità a bassa risoluzione (avvezione + diffusione + spinta del cursore, si spegne piano)
 *   2. granelli: posizione e velocità di ogni granello in una texture float (forze: spinta, vortice, scia, rumore, molla)
 *   3. foto    : l'immagine deformata vicino al cursore, trasparente dove l'energia è alta
 *   4. granelli: disegnati come capsule allungate nella direzione del moto, con una coda che si assottiglia
 */
(() => {
	'use strict';

	const tela = document.getElementById('tela');
	const foto = document.getElementById('scultura');
	const hero = document.querySelector('.hero');
	const invito = document.querySelector('.hero__invito');
	const radice = document.documentElement;

	const riduci = matchMedia('(prefers-reduced-motion: reduce)').matches;
	const grossolano = matchMedia('(pointer: coarse)').matches;
	const leggero = grossolano || (navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 4;

	const senzaWebgl = () => radice.classList.add('senza-webgl', 'pronto');

	const gl = tela.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance' });
	if (!gl || !(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'))) {
		senzaWebgl();
		return;
	}

	/* ------------------------------------------------------------------ shader ------------------------------------------------------------------ */

	const COMUNE = `
float h21(vec2 p){ p = fract(p*vec2(233.34, 851.73)); p += dot(p, p + 23.45); return fract(p.x*p.y); }
float rumore(vec2 p){
  vec2 i = floor(p), f = fract(p); vec2 u = f*f*(3.0 - 2.0*f);
  return mix(mix(h21(i), h21(i + vec2(1.0, 0.0)), u.x), mix(h21(i + vec2(0.0, 1.0)), h21(i + vec2(1.0, 1.0)), u.x), u.y);
}
// rotore del rumore: un campo che gira senza sorgenti, così i granelli si arricciano invece di esplodere
vec2 vortice(vec2 p){
  const float e = 0.4;
  float a = rumore(p + vec2(0.0, e)) - rumore(p - vec2(0.0, e));
  float b = rumore(p + vec2(e, 0.0)) - rumore(p - vec2(e, 0.0));
  return vec2(a, -b)/(2.0*e);
}
// respiro lento di tutta la forma, anche a riposo
vec2 respiro(vec2 uv, float t){
  vec2 q = uv*vec2(3.0, 1.6);
  vec2 a = vec2(rumore(q + vec2(t*0.10, 0.0)) - 0.5, rumore(q + vec2(4.3, t*0.08)) - 0.5);
  vec2 q2 = uv*vec2(7.0, 3.8) + vec2(-t*0.17, t*0.12);
  return a + 0.4*vec2(rumore(q2 + 1.3) - 0.5, rumore(q2 + 8.9) - 0.5);
}
// quanta "energia" c'è in un punto: vicinanza al cursore più la scia lasciata
float energia(vec2 px, vec2 ptr, float rag, float pres, float scia){
  vec2 d = px - ptr;
  float f = exp(-dot(d, d)/(rag*rag))*pres;
  return smoothstep(0.07, 0.5, f*1.1 + scia*1.8);
}`;

	const VS_QUADRO = `#version 300 es
layout(location=0) in vec2 aPos;
out vec2 vUv;
void main(){ vUv = aPos*0.5 + 0.5; gl_Position = vec4(aPos, 0.0, 1.0); }`;

	// 1. scia: xy = velocità del liquido (px per fotogramma, y in giù), z = energia lasciata dal passaggio
	const FS_SCIA = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 o;
uniform sampler2D uPrec;
uniform vec2 uTexel, uPtr, uVelPtr, uMisura;
uniform float uRag, uPres, uDiss;
void main(){
  vec4 c0 = texture(uPrec, vUv);
  vec2 da = vUv - c0.xy/uMisura*2.0;                       // il liquido trasporta sé stesso
  vec4 c = texture(uPrec, da)*0.5 + 0.125*(
      texture(uPrec, da + vec2(uTexel.x, 0.0)) + texture(uPrec, da - vec2(uTexel.x, 0.0))
    + texture(uPrec, da + vec2(0.0, uTexel.y)) + texture(uPrec, da - vec2(0.0, uTexel.y)));
  vec2 d = (vUv - uPtr)*uMisura;
  float f = exp(-dot(d, d)/(uRag*uRag))*uPres;
  float rapido = clamp(length(uVelPtr)/7.0, 0.0, 1.0);
  c.xy += uVelPtr*f*0.26;
  c.z = max(c.z, f*rapido);
  c.xyz *= uDiss;
  c.xy = clamp(c.xy, vec2(-40.0), vec2(40.0));
  if (dot(c.xy, c.xy) < 0.0004) c.xy = vec2(0.0);
  if (c.z < 0.004) c.z = 0.0;
  o = vec4(c.xyz, 1.0);
}`;

	// 2. granelli: xy = scostamento da casa (px), zw = velocità (px per fotogramma)
	const FS_GRANELLI = `#version 300 es
precision highp float;
out vec4 o;
uniform sampler2D uStato, uCasa, uScia;
uniform vec2 uMisura, uPtr;
uniform float uRag, uPres, uForza, uT, uDt, uIntro;
${COMUNE}
void main(){
  ivec2 ij = ivec2(gl_FragCoord.xy);
  vec4 casa = texelFetch(uCasa, ij, 0);
  if (casa.w <= 0.0) { o = vec4(0.0); return; }
  vec4 s = texelFetch(uStato, ij, 0);
  vec2 off = s.xy, v = s.zw;
  float tono = casa.z;                       // luminosità del granello: quelli chiari sono più leggeri
  float leggerezza = 0.5 + tono;

  vec2 p = casa.xy*uMisura + off;
  vec4 sc = texture(uScia, clamp(p/uMisura, 0.0, 1.0));
  vec2 dM = p - uPtr;
  float r2 = dot(dM, dM);
  float f = exp(-r2/(uRag*uRag))*uPres;
  vec2 n = dM*inversesqrt(r2 + 1.0);
  float e = clamp(sc.z*2.0 + f, 0.0, 1.0);

  vec2 a = vec2(0.0);
  a += n*f*1.1*uForza*leggerezza;                          // soffiati via dal cursore
  a += vec2(-n.y, n.x)*f*1.4*uForza*(0.3 + tono);          // e fatti girare attorno
  a += (sc.xy*1.1*leggerezza - v)*e*0.09;                  // trascinati dalla scia liquida
  vec2 q = p*0.0105 + vec2(uT*0.3, -uT*0.17);
  a += (vortice(q) + 0.5*vortice(q*2.1 + 3.7))*(e*1.3 + uIntro*1.8)*leggerezza;
  float k = (0.007 + 0.016*(1.0 - e))*(0.6 + tono*0.8)*(1.0 - uIntro*0.8);
  a -= off*k;                                              // molla morbida verso casa

  v += a*uDt;
  v *= pow(mix(0.925, 0.95, e), uDt);
  off += v*uDt;
  if (dot(off, off) < 0.0005 && dot(v, v) < 0.0005) { off = vec2(0.0); v = vec2(0.0); }
  o = vec4(off, v);
}`;

	// 3. foto: deformata vicino al cursore e trasparente dove i granelli sono partiti
	const FS_FOTO = `#version 300 es
precision highp float;
out vec4 o;
uniform sampler2D uImg, uScia;
uniform vec2 uRis, uPtr;
uniform vec4 uRett;
uniform vec3 uFondoImg, uFondo;
uniform float uDpr, uPres, uRag, uForza, uT, uAmb, uMostra;
${COMUNE}
void main(){
  vec2 px = vec2(gl_FragCoord.x, uRis.y*uDpr - gl_FragCoord.y)/uDpr;
  vec2 uv = (px - uRett.xy)/uRett.zw;
  if (uv.x < -0.03 || uv.x > 1.03 || uv.y < -0.06 || uv.y > 1.06) { o = vec4(0.0); return; }
  vec4 sc = texture(uScia, clamp(uv, 0.0, 1.0));
  vec2 d = px - uPtr;
  float f = exp(-dot(d, d)/(uRag*uRag))*uPres;
  vec2 sposta = -d*0.2*uForza*f - sc.xy*8.0*uForza + respiro(uv, uT)*8.0*uAmb;
  vec2 suv = uv + sposta/uRett.zw;
  vec3 col = texture(uImg, suv).rgb;
  vec2 bordo = smoothstep(vec2(0.0), vec2(0.004, 0.01), suv)*smoothstep(vec2(1.0), vec2(0.996, 0.99), suv);
  float chiave = smoothstep(0.015, 0.06, distance(col, uFondoImg));   // via il fondo uniforme della foto
  float E = smoothstep(0.07, 0.5, f*1.1 + sc.z*1.8);
  float A = chiave*bordo.x*bordo.y*(1.0 - E)*uMostra;
  vec3 materia = col*(uFondo/max(uFondoImg, vec3(0.001)));            // la foto prende la luce del fondo pagina
  o = vec4(materia*A, A);
}`;

	// 4. granelli disegnati: un quadrato per istanza, allungato in una capsula lungo la velocità
	const VS_PUNTI = `#version 300 es
precision highp float;
layout(location=0) in vec2 aAngolo;
uniform sampler2D uStato, uCasa, uColore, uScia;
uniform int uLarg;
uniform vec4 uRett;
uniform vec2 uRis, uPtr;
uniform float uRag, uPres, uPunto, uT, uAmb, uMostra, uStrascico;
out vec2 vLoc;
out float vMezza, vR, vA;
out vec3 vCol;
${COMUNE}
void main(){
  ivec2 ij = ivec2(gl_InstanceID % uLarg, gl_InstanceID / uLarg);
  vec4 casa = texelFetch(uCasa, ij, 0);
  vec4 s = texelFetch(uStato, ij, 0);
  vec4 c = texelFetch(uColore, ij, 0);
  vec2 casaPx = uRett.xy + casa.xy*uRett.zw;
  float E = energia(casaPx, uPtr, uRag, uPres, texture(uScia, casa.xy).z);
  float staccato = smoothstep(0.4, 2.5, length(s.xy));
  float a = max(max(E, staccato), 1.0 - uMostra);
  if (a < 0.01 || casa.w <= 0.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }

  vec2 base = casaPx + s.xy + respiro(casa.xy, uT)*8.0*uAmb;
  float vel = length(s.zw);
  vec2 dir = vel > 0.001 ? s.zw/vel : vec2(1.0, 0.0);
  float r = uPunto*casa.w*0.5;
  float lung = min(vel*1.3, 20.0)*uStrascico;
  vec2 lc = aAngolo*vec2(r + lung*0.5 + 1.0, r + 1.0);
  vec2 centro = base - dir*lung*0.5;
  vec2 mondo = centro + dir*lc.x + vec2(-dir.y, dir.x)*lc.y;
  vec2 clip = mondo/uRis*2.0 - 1.0;
  gl_Position = vec4(clip.x, -clip.y, 0.0, 1.0);

  vLoc = lc; vMezza = lung*0.5; vR = r; vA = a;
  vec3 col = c.rgb;
  float lampo = smoothstep(2.0, 15.0, vel);                 // i granelli veloci prendono luce, come metallo liquido
  vCol = mix(col, min(col*1.15 + vec3(0.08), vec3(1.0)), lampo*0.7);
}`;

	const FS_PUNTI = `#version 300 es
precision highp float;
in vec2 vLoc;
in float vMezza, vR, vA;
in vec3 vCol;
uniform float uDpr;
out vec4 o;
void main(){
  vec2 q = vec2(max(abs(vLoc.x) - vMezza, 0.0), vLoc.y);
  float d = length(q) - vR;
  float a = clamp(0.5 - d*uDpr, 0.0, 1.0);
  float coda = vMezza > 0.0 ? clamp(0.5 - vLoc.x/(2.0*(vMezza + vR)), 0.0, 1.0) : 0.0;
  a *= (1.0 - coda*0.6)*vA;
  if (a < 0.004) discard;
  o = vec4(vCol*a, a);
}`;

	function programma(vs, fs) {
		const sh = (tipo, src) => {
			const s = gl.createShader(tipo);
			gl.shaderSource(s, src);
			gl.compileShader(s);
			if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
			return s;
		};
		const p = gl.createProgram();
		gl.attachShader(p, sh(gl.VERTEX_SHADER, vs));
		gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs));
		gl.bindAttribLocation(p, 0, 'aPos');
		gl.linkProgram(p);
		if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
		const u = {};
		const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
		for (let i = 0; i < n; i++) {
			const info = gl.getActiveUniform(p, i);
			u[info.name] = gl.getUniformLocation(p, info.name);
		}
		return { p, u };
	}

	let P;
	try {
		P = {
			scia: programma(VS_QUADRO, FS_SCIA),
			granelli: programma(VS_QUADRO, FS_GRANELLI),
			foto: programma(VS_QUADRO, FS_FOTO),
			punti: programma(VS_PUNTI, FS_PUNTI),
		};
	} catch (err) {
		console.warn('Shader non compilati, resta la foto:', err);
		senzaWebgl();
		return;
	}

	// un solo quadrato: serve sia come schermo intero (passaggi 1-3) sia come sagoma delle capsule (4)
	const vao = gl.createVertexArray();
	gl.bindVertexArray(vao);
	gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
	gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
	gl.enableVertexAttribArray(0);
	gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

	function texture(interno, w, h, formato, tipo, dati, filtro) {
		const t = gl.createTexture();
		gl.bindTexture(gl.TEXTURE_2D, t);
		gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
		gl.texImage2D(gl.TEXTURE_2D, 0, interno, w, h, 0, formato, tipo, dati);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filtro);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filtro);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
		return t;
	}
	function bersaglio(t) {
		const fb = gl.createFramebuffer();
		gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
		gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
		return fb;
	}

	/* ------------------------------------------------------------------ stato ------------------------------------------------------------------ */

	const LARG_TEX = 1024;                         // larghezza delle texture dei granelli
	const S = {
		aspetto: 2.33,
		rett: { x: 0, y: 0, w: 1, h: 1 },          // rettangolo della foto nel canvas, in px CSS
		cssW: 1, cssH: 1, dpr: 1,
		n: 0, altTex: 1, griglia: 1,
		fondoImg: [0.92, 0.914, 0.9], fondo: [0.922, 0.914, 0.898],
		texImg: null, texCasa: null, texColore: null,
		stato: [], fbStato: [], iStato: 0,
		scia: [], fbScia: [], iScia: 0, sciaW: 200, sciaH: 86,
		bersaglio: { x: -9999, y: -9999 }, ptr: { x: -9999, y: -9999 }, prec: { x: -9999, y: -9999 }, velPtr: { x: 0, y: 0 },
		pres: 0, presMeta: 0, giaToccato: false, rilascio: 0,
		intro: riduci ? 0 : 1, mostra: riduci ? 1 : 0, tIntro: 0,
		tempo: 0, quiete: 0, visibile: true, raf: 0, ultimo: 0, dispari: 0,
		giro: null, prossimoGiro: 0,
	};

	// colore del fondo pagina (la foto ne prende la luce)
	{
		const m = getComputedStyle(document.body).backgroundColor.match(/[\d.]+/g);
		if (m) S.fondo = [m[0] / 255, m[1] / 255, m[2] / 255];
	}

	for (let i = 0; i < 2; i++) {
		const t = texture(gl.RGBA16F, S.sciaW, S.sciaH, gl.RGBA, gl.HALF_FLOAT, null, gl.LINEAR);
		S.scia.push(t);
		S.fbScia.push(bersaglio(t));
	}
	function svuotaScia() {
		for (const fb of S.fbScia) {
			gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
			gl.viewport(0, 0, S.sciaW, S.sciaH);
			gl.clearColor(0, 0, 0, 1);
			gl.clear(gl.COLOR_BUFFER_BIT);
		}
	}

	/* ------------------------------------------------------------ dalla foto ai granelli ------------------------------------------------------------ */

	function costruisci(img) {
		S.aspetto = img.naturalWidth / img.naturalHeight || 2.33;
		S.sciaH = Math.max(40, Math.round(S.sciaW / S.aspetto));
		for (const t of S.scia) {
			gl.bindTexture(gl.TEXTURE_2D, t);
			gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, S.sciaW, S.sciaH, 0, gl.RGBA, gl.HALF_FLOAT, null);
		}
		svuotaScia();

		// la foto come texture (mipmap: resta morbida anche rimpicciolita)
		S.texImg = gl.createTexture();
		gl.bindTexture(gl.TEXTURE_2D, S.texImg);
		gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
		gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
		gl.generateMipmap(gl.TEXTURE_2D);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

		// campionamento: un granello per pixel di una griglia ridotta della foto
		const gw = leggero ? 560 : 960;
		const gh = Math.max(1, Math.round(gw / S.aspetto));
		S.griglia = gw;
		const c = document.createElement('canvas');
		c.width = gw; c.height = gh;
		const cx = c.getContext('2d', { willReadFrequently: true });
		cx.imageSmoothingQuality = 'high';
		cx.drawImage(img, 0, 0, gw, gh);
		const px = cx.getImageData(0, 0, gw, gh).data;

		// colore del fondo della foto: media dei quattro angoli
		const lato = Math.max(3, Math.round(gw * 0.012));
		let r = 0, g = 0, b = 0, k = 0;
		for (const [x0, y0] of [[0, 0], [gw - lato, 0], [0, gh - lato], [gw - lato, gh - lato]]) {
			for (let y = y0; y < y0 + lato; y++) for (let x = x0; x < x0 + lato; x++) {
				const i = (y * gw + x) * 4; r += px[i]; g += px[i + 1]; b += px[i + 2]; k++;
			}
		}
		S.fondoImg = [r / k / 255, g / k / 255, b / k / 255];
		const luce = S.fondo.map((v, i) => v / Math.max(S.fondoImg[i], 0.001));

		const casa = [], colore = [];
		for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) {
			const i = (y * gw + x) * 4;
			const R = px[i] / 255, G = px[i + 1] / 255, B = px[i + 2] / 255;
			const dist = Math.hypot(R - S.fondoImg[0], G - S.fondoImg[1], B - S.fondoImg[2]);
			// il fondo non diventa granelli; sul bordo sfumato ne nascono sempre meno
			if (dist < 0.03 || (dist < 0.08 && Math.random() > (dist - 0.03) / 0.05)) continue;
			casa.push((x + 0.5 + (Math.random() - 0.5) * 0.6) / gw, (y + 0.5 + (Math.random() - 0.5) * 0.6) / gh,
				0.2126 * R + 0.7152 * G + 0.0722 * B, 0.85 + Math.random() * 0.35);
			colore.push(Math.min(255, R * luce[0] * 255), Math.min(255, G * luce[1] * 255), Math.min(255, B * luce[2] * 255), 255);
		}
		S.n = casa.length / 4;
		S.altTex = Math.max(1, Math.ceil(S.n / LARG_TEX));
		const tot = LARG_TEX * S.altTex;
		const datiCasa = new Float32Array(tot * 4); datiCasa.set(casa);
		const datiCol = new Uint8Array(tot * 4); datiCol.set(colore);
		S.texCasa = texture(gl.RGBA32F, LARG_TEX, S.altTex, gl.RGBA, gl.FLOAT, datiCasa, gl.NEAREST);
		S.texColore = texture(gl.RGBA8, LARG_TEX, S.altTex, gl.RGBA, gl.UNSIGNED_BYTE, datiCol, gl.NEAREST);

		// stato iniziale: con l'introduzione i granelli partono sparsi e si raccolgono nella forma
		layout();
		const stato = new Float32Array(tot * 4);
		if (S.intro > 0) {
			for (let i = 0; i < S.n; i++) {
				const u = casa[i * 4], v = casa[i * 4 + 1];
				const ang = Math.random() * Math.PI * 2;
				const raggio = Math.pow(Math.random(), 0.6);
				stato[i * 4] = (Math.cos(ang) * 0.5 + (u - 0.5) * 0.6) * S.rett.w * raggio;
				stato[i * 4 + 1] = (Math.sin(ang) * 0.35 + (v - 0.5) * 0.4) * S.rett.h * 1.6 * raggio;
			}
		}
		for (let i = 0; i < 2; i++) {
			const t = texture(gl.RGBA16F, LARG_TEX, S.altTex, gl.RGBA, gl.FLOAT, stato, gl.NEAREST);
			S.stato.push(t);
			S.fbStato.push(bersaglio(t));
		}
		gl.bindFramebuffer(gl.FRAMEBUFFER, null);
	}

	/* ------------------------------------------------------------------ misure ------------------------------------------------------------------ */

	function layout() {
		const b = tela.getBoundingClientRect();
		S.cssW = Math.max(1, b.width);
		S.cssH = Math.max(1, b.height);
		S.dpr = Math.min(window.devicePixelRatio || 1, leggero ? 1.5 : 2);
		tela.width = Math.round(S.cssW * S.dpr);
		tela.height = Math.round(S.cssH * S.dpr);

		// stesso rettangolo per la foto di riserva, il WebGL e l'invito sotto la scultura
		const stretto = innerWidth <= 760;
		const w = stretto ? S.cssW * 1.5 : Math.min(S.cssW * 0.9, 1500, (innerHeight - 330) * S.aspetto);
		const h = w / S.aspetto;
		const y = stretto ? innerHeight * 0.17 : Math.max(100, innerHeight * 0.11);
		S.rett = { x: (S.cssW - w) / 2, y, w, h };
		Object.assign(foto.style, { left: S.rett.x + 'px', top: y + 'px', width: w + 'px', transform: 'none' });
		invito.style.top = Math.round(y + h + (stretto ? 4 : 2)) + 'px';
		invito.style.bottom = 'auto';
	}

	/* ------------------------------------------------------------------ input ------------------------------------------------------------------ */

	function locale(e) {
		const b = tela.getBoundingClientRect();
		return { x: e.clientX - b.left, y: e.clientY - b.top };
	}
	function primoTocco() {
		if (S.giaToccato) return;
		S.giaToccato = true;
		S.giro = null;
		radice.classList.add('toccato');
	}
	hero.addEventListener('pointermove', (e) => {
		const p = locale(e);
		S.bersaglio.x = p.x; S.bersaglio.y = p.y;
		if (e.pointerType === 'mouse' || e.pressure > 0 || e.buttons) {
			if (S.ptr.x < -9000) { S.ptr.x = p.x; S.ptr.y = p.y; S.prec.x = p.x; S.prec.y = p.y; }
			S.presMeta = 1;
			S.rilascio = 0;
			primoTocco();
			sveglia();
		}
	}, { passive: true });
	hero.addEventListener('pointerdown', (e) => {
		const p = locale(e);
		S.bersaglio.x = p.x; S.bersaglio.y = p.y;
		if (e.pointerType !== 'mouse') { S.ptr.x = p.x; S.ptr.y = p.y; S.prec.x = p.x; S.prec.y = p.y; }
		S.presMeta = 1;
		S.rilascio = 0;
		primoTocco();
		sveglia();
	}, { passive: true });
	const lascia = (e) => {
		if (e.pointerType === 'mouse' && e.type !== 'pointerleave') return;
		// col dito la scia resta un attimo dopo il rilascio
		S.rilascio = performance.now() + (e.pointerType === 'mouse' ? 0 : 140);
	};
	hero.addEventListener('pointerup', lascia);
	hero.addEventListener('pointercancel', lascia);
	hero.addEventListener('pointerleave', lascia);

	/* --------------------------------------------- giro dimostrativo: finché nessuno tocca, la forma si muove da sola --------------------------------------------- */

	function aggiornaGiro(ora) {
		if (S.giaToccato || riduci || S.intro > 0.02) return;
		if (!S.giro && ora > S.prossimoGiro) S.giro = { inizio: ora, durata: 3000 };
		if (!S.giro) return;
		const t = (ora - S.giro.inizio) / S.giro.durata;
		if (t >= 1) {
			S.giro = null;
			S.presMeta = 0;
			S.prossimoGiro = ora + 6500;
			return;
		}
		const r = S.rett;
		const e = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
		S.bersaglio.x = r.x + r.w * (0.12 + 0.76 * e);
		S.bersaglio.y = r.y + r.h * (0.5 + 0.22 * Math.sin(t * Math.PI * 2.2));
		if (S.ptr.x < -9000) { S.ptr.x = S.bersaglio.x; S.ptr.y = S.bersaglio.y; S.prec.x = S.ptr.x; S.prec.y = S.ptr.y; }
		S.presMeta = t < 0.9 ? 1 : 0;
	}

	/* ------------------------------------------------------------------ ciclo ------------------------------------------------------------------ */

	function quadro() { gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }

	function passoScia(dt) {
		const { p, u } = P.scia;
		const da = S.iScia, a = 1 - da;
		gl.useProgram(p);
		gl.bindFramebuffer(gl.FRAMEBUFFER, S.fbScia[a]);
		gl.viewport(0, 0, S.sciaW, S.sciaH);
		gl.disable(gl.BLEND);
		gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, S.scia[da]);
		gl.uniform1i(u.uPrec, 0);
		gl.uniform2f(u.uTexel, 1 / S.sciaW, 1 / S.sciaH);
		gl.uniform2f(u.uPtr, (S.ptr.x - S.rett.x) / S.rett.w, (S.ptr.y - S.rett.y) / S.rett.h);
		gl.uniform2f(u.uVelPtr, S.velPtr.x, S.velPtr.y);
		gl.uniform2f(u.uMisura, S.rett.w, S.rett.h);
		gl.uniform1f(u.uRag, raggio());
		gl.uniform1f(u.uPres, S.pres);
		gl.uniform1f(u.uDiss, Math.pow(0.965, dt));
		quadro();
		S.iScia = a;
	}

	function passoGranelli(dt) {
		const { p, u } = P.granelli;
		const da = S.iStato, a = 1 - da;
		gl.useProgram(p);
		gl.bindFramebuffer(gl.FRAMEBUFFER, S.fbStato[a]);
		gl.viewport(0, 0, LARG_TEX, S.altTex);
		gl.disable(gl.BLEND);
		gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, S.stato[da]);
		gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, S.texCasa);
		gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, S.scia[S.iScia]);
		gl.uniform1i(u.uStato, 0); gl.uniform1i(u.uCasa, 1); gl.uniform1i(u.uScia, 2);
		gl.uniform2f(u.uMisura, S.rett.w, S.rett.h);
		gl.uniform2f(u.uPtr, S.ptr.x - S.rett.x, S.ptr.y - S.rett.y);
		gl.uniform1f(u.uRag, raggio());
		gl.uniform1f(u.uPres, S.pres);
		gl.uniform1f(u.uForza, 1.0);
		gl.uniform1f(u.uT, S.tempo);
		gl.uniform1f(u.uDt, dt);
		gl.uniform1f(u.uIntro, S.intro);
		quadro();
		S.iStato = a;
	}

	function disegna() {
		gl.bindFramebuffer(gl.FRAMEBUFFER, null);
		gl.viewport(0, 0, tela.width, tela.height);
		gl.clearColor(0, 0, 0, 0);
		gl.clear(gl.COLOR_BUFFER_BIT);
		gl.enable(gl.BLEND);
		gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
		const amb = riduci ? 0 : 1;

		// la foto
		{
			const { p, u } = P.foto;
			gl.useProgram(p);
			gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, S.texImg);
			gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, S.scia[S.iScia]);
			gl.uniform1i(u.uImg, 0); gl.uniform1i(u.uScia, 1);
			gl.uniform2f(u.uRis, S.cssW, S.cssH);
			gl.uniform1f(u.uDpr, S.dpr);
			gl.uniform4f(u.uRett, S.rett.x, S.rett.y, S.rett.w, S.rett.h);
			gl.uniform3fv(u.uFondoImg, S.fondoImg);
			gl.uniform3fv(u.uFondo, S.fondo);
			gl.uniform2f(u.uPtr, S.ptr.x, S.ptr.y);
			gl.uniform1f(u.uPres, S.pres);
			gl.uniform1f(u.uRag, raggio());
			gl.uniform1f(u.uForza, 1.0);
			gl.uniform1f(u.uT, S.tempo);
			gl.uniform1f(u.uAmb, amb);
			gl.uniform1f(u.uMostra, S.mostra);
			quadro();
		}
		// i granelli (solo quelli staccati o vicini al cursore superano il test e vengono disegnati)
		{
			const { p, u } = P.punti;
			gl.useProgram(p);
			gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, S.stato[S.iStato]);
			gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, S.texCasa);
			gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, S.texColore);
			gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, S.scia[S.iScia]);
			gl.uniform1i(u.uStato, 0); gl.uniform1i(u.uCasa, 1); gl.uniform1i(u.uColore, 2); gl.uniform1i(u.uScia, 3);
			gl.uniform1i(u.uLarg, LARG_TEX);
			gl.uniform4f(u.uRett, S.rett.x, S.rett.y, S.rett.w, S.rett.h);
			gl.uniform2f(u.uRis, S.cssW, S.cssH);
			gl.uniform2f(u.uPtr, S.ptr.x, S.ptr.y);
			gl.uniform1f(u.uRag, raggio());
			gl.uniform1f(u.uPres, S.pres);
			gl.uniform1f(u.uPunto, (S.rett.w / S.griglia) * 1.3);
			gl.uniform1f(u.uT, S.tempo);
			gl.uniform1f(u.uAmb, amb);
			gl.uniform1f(u.uMostra, S.mostra);
			gl.uniform1f(u.uStrascico, riduci ? 0.3 : 1);
			gl.uniform1f(P.punti.u.uDpr, S.dpr);
			gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, S.n);
		}
	}

	// raggio d'azione: proporzionato alla scultura
	const raggio = () => Math.max(60, Math.min(150, S.rett.w * 0.085));

	function fotogramma(ora) {
		S.raf = 0;
		if (!S.visibile) return;
		const ms = Math.min(100, ora - (S.ultimo || ora));
		S.ultimo = ora;
		const dt = Math.min(3, Math.max(0.25, ms / 16.667));

		aggiornaGiro(ora);
		if (S.rilascio && ora > S.rilascio) { S.presMeta = 0; S.rilascio = 0; }

		// il puntatore vero è inseguito con morbidezza: la velocità che ne esce guida la scia
		const k = 1 - Math.pow(1 - 0.24, dt);
		if (S.ptr.x > -9000) {
			S.ptr.x += (S.bersaglio.x - S.ptr.x) * k;
			S.ptr.y += (S.bersaglio.y - S.ptr.y) * k;
		}
		const vx = Math.max(-50, Math.min(50, (S.ptr.x - S.prec.x) / dt));
		const vy = Math.max(-50, Math.min(50, (S.ptr.y - S.prec.y) / dt));
		S.prec.x = S.ptr.x; S.prec.y = S.ptr.y;
		S.velPtr.x += (vx - S.velPtr.x) * 0.5;
		S.velPtr.y += (vy - S.velPtr.y) * 0.5;
		const kp = S.presMeta > S.pres ? 0.1 : 0.035;
		S.pres += (S.presMeta - S.pres) * (1 - Math.pow(1 - kp, dt));
		if (S.pres < 0.001 && S.presMeta === 0) S.pres = 0;

		// introduzione: i granelli si raccolgono (circa 3 s), poi la foto vera prende il loro posto
		if (S.intro > 0) {
			S.tIntro += ms;
			const t = Math.min(1, S.tIntro / 3400);
			S.intro = 1 - t * t * (3 - 2 * t);
			S.mostra = Math.min(1, Math.max(0, (t - 0.72) / 0.28));
			if (t >= 1) { S.intro = 0; S.mostra = 1; S.prossimoGiro = ora + 900; }
		}

		const attivo = S.pres > 0.001 || S.intro > 0 || S.giro;
		S.quiete = attivo ? 0 : S.quiete + dt;

		if (S.quiete < 260) {
			S.tempo += dt / 60 * (1 + S.pres * 1.5);
			passoScia(dt);
			passoGranelli(dt);
			disegna();
		} else {
			// tutto fermo: niente simulazione, solo il respiro della forma a mezzo ritmo
			if (S.quiete < 270) svuotaScia();
			if (riduci) { disegna(); return; }
			if (S.dispari++ % 2 === 0) { S.tempo += dt * 2 / 60; disegna(); }
		}
		S.raf = requestAnimationFrame(fotogramma);
	}

	function sveglia() {
		if (!S.raf && S.visibile && S.n) { S.ultimo = 0; S.raf = requestAnimationFrame(fotogramma); }
	}

	/* ------------------------------------------------------------------ avvio ------------------------------------------------------------------ */

	function avvia() {
		try {
			costruisci(foto);
		} catch (err) {
			console.warn('Particelle non disponibili, resta la foto:', err);
			senzaWebgl();
			return;
		}
		requestAnimationFrame(() => radice.classList.add('pronto'));
		new IntersectionObserver(([v]) => {
			S.visibile = v.isIntersecting;
			if (S.visibile) sveglia();
		}).observe(hero);
		let attesa = 0;
		addEventListener('resize', () => {
			cancelAnimationFrame(attesa);
			attesa = requestAnimationFrame(() => { layout(); S.quiete = 0; sveglia(); });
		});
		tela.addEventListener('webglcontextlost', (e) => { e.preventDefault(); cancelAnimationFrame(S.raf); senzaWebgl(); });
		sveglia();
	}

	if (foto.complete && foto.naturalWidth) avvia();
	else {
		foto.addEventListener('load', avvia, { once: true });
		foto.addEventListener('error', senzaWebgl, { once: true });
	}
})();
