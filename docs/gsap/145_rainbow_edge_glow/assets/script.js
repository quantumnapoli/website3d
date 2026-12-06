// 145 · Rainbow Edge Glow
// Un alone iridescente pastello vive lungo il perimetro dello schermo (shader a tutto schermo su un canvas fisso
// sommato in "screen"). L'intensità respira; i colori ruotano lungo il bordo; a ogni domanda un'onda di luce
// parte dal centro del lato basso e percorre il perimetro nei due versi fino a incontrarsi in alto.
// Allo scroll l'alone entra con la sezione e si spegne quando la sezione esce.
import * as THREE from 'three';

gsap.registerPlugin(ScrollTrigger);

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const canvas = document.querySelector('.eg-glow');
const stage = document.querySelector('.eg-stage');
const sticky = document.querySelector('.eg-sticky');
const asked = document.querySelector('.eg-asked');
const askedText = document.querySelector('.eg-asked__text');
const answer = document.querySelector('.eg-answer');
const answerText = document.querySelector('.eg-answer__text');
const srOut = document.querySelector('.eg-sr');
const chips = [...document.querySelectorAll('.eg-chip')];
const askBtn = document.querySelector('.eg-ask');
const photo = document.querySelector('.eg-photo');

// ---------- Lenis (una sola istanza, sincronizzata col ticker GSAP) ----------
const lenis = new Lenis({ lerp: 0.1, smoothWheel: true });
lenis.on('scroll', ScrollTrigger.update);
gsap.ticker.add((t) => lenis.raf(t * 1000));
gsap.ticker.lagSmoothing(0);

// ---------- domande e risposte (consigli generici, nessun dato tecnico) ----------
const QA = [
	{
		q: 'Che luce fa, la sera?',
		a: 'Calda e diffusa. La carta filtra la lampadina e ammorbidisce le ombre: la stanza resta in penombra, il tavolo no.',
	},
	{
		q: 'Dove sta meglio?',
		a: 'Su un piano basso, vicino a una parete chiara: la luce rimbalza sul muro e sembra più grande di quanto sia.',
	},
	{
		q: 'Come si pulisce?',
		a: "Con un pennello morbido e asciutto, dall'alto verso il basso. Niente acqua: la carta la assorbe e si segna.",
	},
];

// stato condiviso dell'alone (animato da GSAP, letto dallo shader)
const glow = {
	vis: 0, // presenza data dallo scroll (0..1, smorzata)
	visTarget: 0,
	energy: 0.45, // intensità di base: sale quando l'assistente "pensa" e parla
	wave: 0, // posizione dell'onda lungo il perimetro (0 = in basso, 1 = si incontra in alto)
	waveAmp: 0, // forza dell'onda
};

// ---------- WebGL ----------
let renderer = null;
try {
	renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'low-power' });
} catch (e) {
	renderer = null;
}

let uniforms = null;
let render = () => {};
if (renderer) {
	document.documentElement.classList.add('has-webgl');
	renderer.setClearColor(0x000000, 1);
	const dpr = Math.min(window.devicePixelRatio || 1, 2);
	renderer.setPixelRatio(dpr);

	const scene = new THREE.Scene();
	const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
	uniforms = {
		uRes: { value: new THREE.Vector2(1, 1) },
		uDpr: { value: dpr },
		uTime: { value: 0 },
		uVis: { value: 0 },
		uEnergy: { value: 0.45 },
		uWave: { value: 0 },
		uWaveAmp: { value: 0 },
		uRadius: { value: 28 },
		uMotion: { value: reduceMotion ? 0 : 1 },
	};
	const material = new THREE.ShaderMaterial({
		uniforms,
		depthTest: false,
		depthWrite: false,
		vertexShader: /* glsl */ `
			void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }
		`,
		fragmentShader: /* glsl */ `
			precision highp float;
			uniform vec2 uRes;
			uniform float uDpr, uTime, uVis, uEnergy, uWave, uWaveAmp, uRadius, uMotion;
			const float TAU = 6.2831853;

			// palette pastello: pesca, rosa, lilla, cielo, menta (ciclica)
			vec3 pal(float t) {
				t = fract(t) * 5.0;
				vec3 c0 = vec3(1.00, 0.70, 0.55);
				vec3 c1 = vec3(1.00, 0.60, 0.78);
				vec3 c2 = vec3(0.74, 0.64, 1.00);
				vec3 c3 = vec3(0.54, 0.80, 1.00);
				vec3 c4 = vec3(0.60, 0.96, 0.84);
				float f = fract(t);
				f = f * f * (3.0 - 2.0 * f);
				if (t < 1.0) return mix(c0, c1, f);
				if (t < 2.0) return mix(c1, c2, f);
				if (t < 3.0) return mix(c2, c3, f);
				if (t < 4.0) return mix(c3, c4, f);
				return mix(c4, c0, f);
			}

			// coordinata lungo il bordo (0..1): angolo normalizzato sulle proporzioni dello schermo, che parte dal
			// centro del lato basso e gira in senso antiorario. È continua ovunque (niente cuciture agli angoli).
			float perim(vec2 p, vec2 h) {
				return fract((atan(p.y / h.y, p.x / h.x) + 1.5707963) / TAU);
			}

			float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }

			void main() {
				vec2 h = 0.5 * uRes;
				vec2 p = gl_FragCoord.xy - h;
				float r = uRadius * uDpr;
				// distanza dal bordo del rettangolo arrotondato (positiva verso l'interno)
				vec2 q = abs(p) - h + r;
				float sd = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
				float d = max(-sd, 0.0) / uDpr; // in px CSS
				float outside = step(0.0, sd);  // fuori dagli angoli arrotondati: nero

				float t = uTime * uMotion;
				float s = perim(p, h);

				// onda: parte da s = 0 e corre nei due versi
				float ds = min(s, 1.0 - s) * 2.0;           // 0 in basso, 1 in alto
				float front = uWave;
				// l'onda vive solo vicino al bordo: si attenua con la distanza, così non disegna raggi verso il centro
				float nearEdge = exp(-d / 70.0);
				float pulse = exp(-pow((ds - front) / 0.06, 2.0)) * uWaveAmp * nearEdge;
				// scia dietro il fronte
				float trail = smoothstep(front, front - 0.5, ds) * step(ds, front) * uWaveAmp * 0.35 * nearEdge;

				// respiro e lobi che scorrono lungo il bordo
				float breath = 0.5 + 0.5 * sin(t * 1.25);
				float lobes = 0.62 + 0.38 * sin(s * TAU * 3.0 - t * 0.7 + 1.3 * sin(s * TAU * 2.0 + t * 0.45));
				float energy = uEnergy * (0.86 + 0.14 * breath);

				// spessore: largo e morbido, con un filo più luminoso vicino al bordo
				float w = 16.0 + 22.0 * energy + 40.0 * pulse + 8.0 * breath * uMotion;
				float wB = 16.0 + 22.0 * energy;            // il velo largo non segue l'onda
				// per l'alone largo si sommano i contributi dei quattro lati: niente spigolo lungo le diagonali
				vec2 e0 = (h + p) / uDpr, e1 = (h - p) / uDpr;    // distanze dai quattro lati in px CSS
				float halo = min(1.0, exp(-e0.x / w) + exp(-e1.x / w) + exp(-e0.y / w) + exp(-e1.y / w));
				float wb = wB * 3.2;
				float bloom = min(1.0, exp(-e0.x / wb) + exp(-e1.x / wb) + exp(-e0.y / wb) + exp(-e1.y / wb));
				float rim = exp(-d / (w * 0.16));             // filo luminoso sul bordo (segue gli angoli arrotondati)

				// colore: periodico lungo il bordo (moltiplicatore intero) e lentamente rotante nel tempo
				vec3 col = pal(s * 2.0 + t * 0.035 + 0.08 * sin(t * 0.3 + s * TAU));
				vec3 colW = pal(s * 2.0 + t * 0.035 + 0.5);

				// il velo largo usa un colore medio senza lobi: verso il centro non deve disegnare raggi
				vec3 colAvg = vec3(0.80, 0.74, 0.90);
				float I = (halo * 0.75 + rim * 0.45) * (0.3 + 0.7 * energy) * lobes;
				I += (halo * 1.1 + rim * 0.7) * (pulse + trail);
				vec3 c = col * I + colW * rim * pulse * 0.4;
				c += mix(colAvg, col, nearEdge) * bloom * 0.1 * (0.3 + 0.7 * energy);
				c *= uVis * (1.0 - outside);

				// dithering contro le bande
				c += (hash(gl_FragCoord.xy + t) - 0.5) / 255.0;
				gl_FragColor = vec4(max(c, 0.0), 1.0);
			}
		`,
	});
	scene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material));

	const resize = () => {
		const w = window.innerWidth;
		const h = window.innerHeight;
		renderer.setSize(w, h, false);
		uniforms.uRes.value.set(w * dpr, h * dpr);
		uniforms.uRadius.value = w < 820 ? 40 : 22;
	};
	window.addEventListener('resize', resize);
	resize();

	let idleFrames = 0;
	render = (time) => {
		uniforms.uTime.value = time;
		uniforms.uVis.value = glow.vis;
		uniforms.uEnergy.value = glow.energy;
		uniforms.uWave.value = glow.wave;
		uniforms.uWaveAmp.value = glow.waveAmp;
		// quando l'alone è spento basta un ultimo frame nero
		if (glow.vis < 0.002 && glow.waveAmp < 0.002) {
			if (idleFrames > 2) return;
			idleFrames++;
		} else idleFrames = 0;
		renderer.render(scene, camera);
	};
}

// ---------- presenza legata allo scroll ----------
let autoAsked = false;
// entra nel primo quinto della sezione, resta, si spegne nell'ultimo quinto
ScrollTrigger.create({
	trigger: stage,
	start: 'top 70%',
	end: 'bottom 30%',
	onUpdate: (self) => {
		const p = self.progress;
		const fadeIn = gsap.utils.clamp(0, 1, p / 0.22);
		const fadeOut = 1 - gsap.utils.clamp(0, 1, (p - 0.8) / 0.2);
		glow.visTarget = Math.min(fadeIn, fadeOut);
		if (p > 0.18 && !autoAsked) {
			autoAsked = true;
			ask(0, 0.5);
		}
	},
	onLeave: () => { glow.visTarget = 0; },
	onLeaveBack: () => { glow.visTarget = 0; },
});

// ---------- domanda → onda → risposta che si scrive ----------
let current = -1;
let typingTl = null;

function wavePulse(strength = 1) {
	gsap.killTweensOf(glow, 'wave,waveAmp');
	glow.wave = 0;
	glow.waveAmp = 0;
	if (reduceMotion) {
		gsap.timeline()
			.to(glow, { waveAmp: 0.6 * strength, duration: 0.3, ease: 'sine.out' })
			.to(glow, { waveAmp: 0, duration: 0.9, ease: 'sine.inOut' });
		return;
	}
	gsap.timeline()
		.to(glow, { waveAmp: strength, duration: 0.25, ease: 'sine.out' }, 0)
		.to(glow, { wave: 1.15, duration: 1.5, ease: 'power2.inOut' }, 0)
		.to(glow, { waveAmp: 0, duration: 0.7, ease: 'sine.in' }, 1.0);
}

function ask(i, delay = 0) {
	current = i;
	const { q, a } = QA[i];
	chips.forEach((c, k) => c.classList.toggle('is-active', k === i));
	if (typingTl) typingTl.kill();

	const typed = { n: 0 };
	typingTl = gsap.timeline({ delay });
	typingTl
		.add(() => {
			askedText.textContent = q;
			asked.classList.add('is-on');
			answer.classList.add('is-typing');
			answerText.textContent = '';
			srOut.textContent = '';
			wavePulse(1);
		})
		// "pensa": l'alone si gonfia
		.to(glow, { energy: 1, duration: 0.7, ease: 'sine.out' }, 0)
		.fromTo(asked, { '--pulse': 1 }, { '--pulse': 1.9, duration: 0.35, yoyo: true, repeat: 3, ease: 'sine.inOut' }, 0)
		.to(photo, { '--riflesso': 0.38, duration: 0.6, ease: 'sine.out' }, 0)
		// la risposta arriva parola per parola (ritmo leggermente irregolare)
		.to(typed, {
			n: a.length,
			duration: reduceMotion ? 0.01 : a.length * 0.028,
			ease: 'none',
			onUpdate: () => {
				answerText.textContent = a.slice(0, Math.round(typed.n));
			},
		}, 0.75)
		.to(glow, { energy: 0.78, duration: 0.8, ease: 'sine.inOut' }, 0.9)
		.add(() => {
			answer.classList.remove('is-typing');
			srOut.textContent = a;
		})
		.to(glow, { energy: 0.45, duration: 1.6, ease: 'sine.inOut' })
		.to(photo, { '--riflesso': 0, duration: 1.6, ease: 'sine.inOut' }, '<');
}

chips.forEach((chip) => {
	chip.addEventListener('click', (e) => {
		e.stopPropagation();
		ask(Number(chip.dataset.q));
	});
});
askBtn.addEventListener('click', (e) => {
	e.stopPropagation();
	ask((current + 1) % QA.length);
});
// un tocco sulla scena (fuori dai pulsanti) fa solo partire un'onda
sticky.addEventListener('pointerdown', (e) => {
	if (e.target.closest('button')) return;
	if (glow.vis < 0.1) return;
	wavePulse(0.75);
});

// ---------- un solo RAF: il ticker GSAP ----------
gsap.ticker.add((time) => {
	// presenza smorzata (mai agganciata rigidamente allo scroll)
	glow.vis += (glow.visTarget - glow.vis) * 0.06;
	render(time);
});
