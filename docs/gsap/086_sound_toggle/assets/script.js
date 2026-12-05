// 086 · Sound Toggle
// Audio muto di default. Al primo tocco si crea l'AudioContext (i browser lo permettono solo dopo un gesto)
// e parte un ambient sintetizzato: accordo di oscillatori leggermente stonati, filtro passa-basso
// che respira lentamente, entrata e uscita in dissolvenza. Le barre leggono il segnale da un AnalyserNode.
// La scelta resta in localStorage: se l'ultima volta era acceso, riparte al primo gesto sulla pagina.
const KEY = 'demo086-sound';
const btn = document.querySelector('.sound');
const corner = document.querySelector('.corner-sound');
const label = document.querySelector('.sound__label');
const bars = [...document.querySelectorAll('.sound__bar')];
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

let ac = null, master = null, analyser = null, data = null;
let playing = false;

function build() {
	ac = new (window.AudioContext || window.webkitAudioContext)();
	master = ac.createGain();
	master.gain.value = 0;

	const filter = ac.createBiquadFilter();
	filter.type = 'lowpass';
	filter.frequency.value = 700;
	filter.Q.value = 0.8;

	// il filtro "respira": un LFO molto lento ne muove la frequenza
	const lfo = ac.createOscillator();
	const lfoGain = ac.createGain();
	lfo.frequency.value = 0.07;
	lfoGain.gain.value = 420;
	lfo.connect(lfoGain).connect(filter.frequency);
	lfo.start();

	// accordo di La minore 9 su più ottave, ogni voce un po' stonata
	const notes = [110, 164.81, 220, 261.63, 329.63, 493.88];
	notes.forEach((f, i) => {
		['sawtooth', 'triangle'].forEach((type, k) => {
			const o = ac.createOscillator();
			o.type = type;
			o.frequency.value = f;
			o.detune.value = (k ? 7 : -7) + (i % 2 ? 3 : -3);
			const g = ac.createGain();
			g.gain.value = (type === 'sawtooth' ? 0.022 : 0.05) / (1 + i * 0.35);
			// tremolo lento e sfasato per voce
			const trem = ac.createOscillator();
			const tremGain = ac.createGain();
			trem.frequency.value = 0.11 + i * 0.037;
			tremGain.gain.value = g.gain.value * 0.6;
			trem.connect(tremGain).connect(g.gain);
			trem.start();
			o.connect(g).connect(filter);
			o.start();
		});
	});

	analyser = ac.createAnalyser();
	analyser.fftSize = 64;
	analyser.smoothingTimeConstant = 0.85;
	data = new Uint8Array(analyser.frequencyBinCount);
	filter.connect(master).connect(analyser).connect(ac.destination);
}

function setState(on) {
	playing = on;
	btn.setAttribute('aria-pressed', on);
	btn.setAttribute('aria-label', on ? 'Disattiva il suono' : 'Attiva il suono');
	label.textContent = on ? 'Suono attivo' : 'Suono spento';
	document.body.classList.toggle('is-playing', on);
	localStorage.setItem(KEY, on ? 'on' : 'off');
}

async function toggle(force) {
	const on = typeof force === 'boolean' ? force : !playing;
	if (on && !ac) build();
	if (!ac) return setState(false);
	if (on && ac.state === 'suspended') await ac.resume();
	const now = ac.currentTime;
	master.gain.cancelScheduledValues(now);
	master.gain.setValueAtTime(master.gain.value, now);
	// dissolvenza: 2,5 s in entrata, 1 s in uscita
	master.gain.linearRampToValueAtTime(on ? 0.9 : 0, now + (on ? 2.5 : 1));
	setState(on);
}

btn.addEventListener('click', () => toggle());
corner.addEventListener('click', () => toggle());

// scelta ricordata: riparte al primo gesto (pointerdown o tasto), mai da solo
if (localStorage.getItem(KEY) === 'on') {
	label.textContent = 'Suono attivo al primo tocco';
	const resume = e => {
		if (btn.contains(e.target) || corner.contains(e.target)) return; // ci pensa il click
		toggle(true);
		removeEventListener('pointerdown', resume);
		removeEventListener('keydown', resume);
	};
	addEventListener('pointerdown', resume);
	addEventListener('keydown', resume);
}

// --- Barre: col suono seguono le frequenze, da muto si posano
const setters = bars.map(b => gsap.quickTo(b, 'scaleY', { duration: 0.18, ease: 'power2.out' }));
gsap.ticker.add(time => {
	if (playing && analyser) {
		analyser.getByteFrequencyData(data);
		setters.forEach((set, i) => {
			const v = data[1 + ((i * 3) % (data.length - 1))] / 255;
			const wobble = reduceMotion ? 0 : Math.sin(time * 6 + i * 1.7) * 0.12;
			set(Math.min(1, Math.max(0.18, v * 1.6 + wobble)));
		});
	} else {
		setters.forEach(set => set(0.18));
	}
});
