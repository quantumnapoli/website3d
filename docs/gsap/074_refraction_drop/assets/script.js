// 074 · Refraction Drop
// Goccia nera sfaccettata che rifrange ciò che ha dietro. Lo sfondo (tipografia disegnata su canvas)
// viene renderizzato in un render target; lo shader della goccia lo campiona spostato dalla normale
// di ogni faccia, separando i canali RGB (aberrazione cromatica) e aggiungendo fresnel e riflesso.
import * as THREE from 'three';

const canvas = document.querySelector('.rd-canvas');
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.autoClear = false;

// ---------- sfondo: tipografia su canvas 2D ----------
const bgCanvas = document.createElement('canvas');
const bgCtx = bgCanvas.getContext('2d');
const bgTex = new THREE.CanvasTexture(bgCanvas);
bgTex.colorSpace = THREE.SRGBColorSpace;

function drawBackground(w, h) {
	bgCanvas.width = w;
	bgCanvas.height = h;
	const c = bgCtx;
	c.fillStyle = '#e9e5dc';
	c.fillRect(0, 0, w, h);

	// fasce di colore: danno qualcosa da "piegare" alla rifrazione
	const bands = [['#d9502f', 0.18], ['#2f4fd9', 0.62], ['#e0b32c', 0.84]];
	for (const [col, y] of bands) {
		c.fillStyle = col;
		c.fillRect(0, h * y, w, Math.max(6, h * 0.012));
	}

	// righe di testo enormi, alternate e sfalsate
	const words = ['PROFONDO', 'LUCE', 'RIFLESSO', 'SUPERFICIE', 'NERO', 'GOCCIA'];
	const size = Math.round(Math.min(w, h * 1.4) * 0.15);
	c.fillStyle = '#16140f';
	c.textBaseline = 'middle';
	const rows = Math.ceil(h / (size * 0.95)) + 1;
	for (let r = 0; r < rows; r++) {
		const italic = r % 2 === 1;
		c.font = `${italic ? 'italic 400' : '700'} ${size}px ${italic ? 'Georgia, "Times New Roman", serif' : 'ui-sans-serif, system-ui, "Helvetica Neue", Arial, sans-serif'}`;
		let x = -((r * 0.37) % 1) * size * 3;
		const y = r * size * 0.95 + size * 0.2;
		let i = r;
		while (x < w) {
			const word = words[i++ % words.length] + '  ';
			c.fillText(word, x, y);
			x += c.measureText(word).width;
		}
	}
	bgTex.needsUpdate = true;
}

const bgScene = new THREE.Scene();
const orthoCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
bgScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.MeshBasicMaterial({ map: bgTex, depthTest: false, depthWrite: false })));

const rt = new THREE.WebGLRenderTarget(1, 1, { colorSpace: THREE.SRGBColorSpace });

// ---------- goccia ----------
const geo = new THREE.IcosahedronGeometry(1, 1); // già non indicizzata: facce separate
{
	const p = geo.attributes.position;
	const v = new THREE.Vector3();
	for (let i = 0; i < p.count; i++) {
		v.fromBufferAttribute(p, i);
		// la parte alta si stringe in punta, la parte bassa resta tonda
		const up = Math.max(v.y, 0);
		const taper = 1 - Math.pow(up, 1.3) * 0.82;
		v.x *= taper;
		v.z *= taper;
		v.y = v.y > 0 ? v.y * 1.55 : v.y * 0.95;
		p.setXYZ(i, v.x, v.y - 0.2, v.z);
	}
}

const dropMat = new THREE.ShaderMaterial({
	uniforms: {
		uTex: { value: rt.texture },
		uRes: { value: new THREE.Vector2(1, 1) },
		uTime: { value: 0 },
		uPulse: { value: 0 },
	},
	vertexShader: /* glsl */ `
		uniform float uTime;
		uniform float uPulse;
		varying vec3 vView;
		void main(){
			// respiro lento più l'impulso della pressione
			float s = 1.0 + 0.03 * sin(uTime * 1.7) + 0.12 * uPulse;
			vec4 mv = modelViewMatrix * vec4(position * s, 1.0);
			vView = mv.xyz;
			gl_Position = projectionMatrix * mv;
		}
	`,
	fragmentShader: /* glsl */ `
		uniform sampler2D uTex;
		uniform vec2 uRes;
		varying vec3 vView;
		void main(){
			vec2 uv = gl_FragCoord.xy / uRes;
			// normale piatta della faccia (sfaccettatura netta)
			vec3 n = normalize(cross(dFdx(vView), dFdy(vView)));
			vec3 v = normalize(-vView);
			float ndv = max(dot(n, v), 0.0);
			float fres = pow(1.0 - ndv, 5.0);

			// rifrazione: lo sfondo viene spostato lungo la normale, ogni canale un po' di più
			vec2 off = n.xy * (0.10 + 0.08 * (1.0 - ndv));
			float r = texture2D(uTex, uv - off * 1.00).r;
			float g = texture2D(uTex, uv - off * 1.05).g;
			float b = texture2D(uTex, uv - off * 1.11).b;
			vec3 refr = vec3(r, g, b);

			// vetro nero: lo sfondo arriva scurito e leggermente freddo
			vec3 col = refr * vec3(0.045, 0.047, 0.058) + vec3(0.002);

			// luce: un riflesso netto e un bordo chiaro
			vec3 l = normalize(vec3(-0.45, 0.75, 0.55));
			vec3 h = normalize(l + v);
			float spec = pow(max(dot(n, h), 0.0), 80.0);
			col += spec * 1.2 + fres * vec3(0.75, 0.76, 0.82) * 0.45;
			gl_FragColor = vec4(col, 1.0);
			// lo sfondo è stato letto in spazio lineare: riconverto per lo schermo
			#include <colorspace_fragment>
		}
	`,
});

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 50);
camera.position.set(0, 0, 6);
const drop = new THREE.Mesh(geo, dropMat);
scene.add(drop);

// ombra morbida sotto la goccia
const shadowMat = new THREE.ShaderMaterial({
	transparent: true,
	depthWrite: false,
	uniforms: { uO: { value: 0.32 } },
	vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
	fragmentShader: `uniform float uO; varying vec2 vUv; void main(){ float d = length(vUv - 0.5) * 2.0; gl_FragColor = vec4(0.06,0.05,0.04, uO * smoothstep(1.0, 0.0, d)); }`,
});
const shadow = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.5), shadowMat);
shadow.position.set(0, -1.55, -0.5);
scene.add(shadow);

// ---------- puntatore ----------
const target = new THREE.Vector2();
const pointer = new THREE.Vector2();
let pulse = 0, pulseVel = 0;
addEventListener('pointermove', (e) => {
	target.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
});
addEventListener('pointerdown', (e) => {
	target.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
	pulseVel += 9; // la pressione dà un colpo alla molla
});

// ---------- resize ----------
let scale = 1;
function resize() {
	const w = innerWidth, h = innerHeight;
	renderer.setSize(w, h, false);
	const size = renderer.getDrawingBufferSize(new THREE.Vector2());
	rt.setSize(size.x, size.y);
	dropMat.uniforms.uRes.value.copy(size);
	drawBackground(size.x, size.y);
	camera.aspect = w / h;
	camera.updateProjectionMatrix();
	scale = Math.min(1, (w / h) * 1.25) * 0.95;
}
addEventListener('resize', resize);
resize();

// ---------- loop ----------
const clock = new THREE.Clock();
renderer.setAnimationLoop(() => {
	const dt = Math.min(clock.getDelta(), 0.05);
	const t = clock.elapsedTime;
	pointer.lerp(target, 0.06);

	// molla smorzata per l'impulso
	pulseVel += (-pulse * 60 - pulseVel * 7) * dt;
	pulse += pulseVel * dt;

	dropMat.uniforms.uTime.value = reduced ? 0 : t;
	dropMat.uniforms.uPulse.value = pulse;
	drop.scale.setScalar(scale);
	drop.rotation.y = (reduced ? 0 : t * 0.35) + pointer.x * 0.9;
	drop.rotation.x = -pointer.y * 0.35;
	drop.rotation.z = -pointer.x * 0.12;
	drop.position.x = pointer.x * 0.35 * scale;
	drop.position.y = (reduced ? 0 : Math.sin(t * 0.9) * 0.06) + pointer.y * 0.15;
	shadow.scale.setScalar(scale);
	shadow.position.x = drop.position.x;
	shadow.position.y = -1.55 * scale;
	shadowMat.uniforms.uO.value = 0.3 - drop.position.y * 0.3;

	renderer.setRenderTarget(rt);
	renderer.clear();
	renderer.render(bgScene, orthoCam);
	renderer.setRenderTarget(null);
	renderer.clear();
	renderer.render(bgScene, orthoCam);
	renderer.render(scene, camera);
});
