// 072 · Data Scroll Attributes
// Mini implementazione didattica degli attributi data-scroll di Locomotive Scroll v5, su Lenis.
// Attributi supportati:
//   data-scroll                     elemento osservato
//   data-scroll-speed="n"           parallasse (negativo = verso l'alto più lento)
//   data-scroll-class="nome"        classe aggiunta in vista (default "is-inview")
//   data-scroll-repeat              rimuove la classe quando esce (senza: resta)
//   data-scroll-offset="a,b"        offset di ingresso/uscita (px o % della viewport)
//   data-scroll-css-progress        scrive --progress (0..1) sull'elemento
//   data-scroll-event-progress="n"  emette l'evento "n" con detail.progress
//   data-scroll-call="n"            emette "scrollcall" con { nome, direzione: 'enter'|'leave' }

class MiniLocomotive {
	constructor() {
		this.riduci = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
		this.lenis = new Lenis({ lerp: 0.1 });
		this.elementi = [...document.querySelectorAll('[data-scroll]')].map((el) => this.leggi(el));
		this.misura();
		window.addEventListener('resize', () => this.misura());
		this.lenis.on('scroll', () => this.aggiorna());

		const raf = (t) => {
			this.lenis.raf(t);
			requestAnimationFrame(raf);
		};
		requestAnimationFrame(raf);
		this.aggiorna();
	}

	leggi(el) {
		const d = el.dataset;
		const [inizio = '0', fine = '0'] = (d.scrollOffset || '0,0').split(',');
		return {
			el,
			speed: d.scrollSpeed !== undefined ? parseFloat(d.scrollSpeed) : null,
			classe: d.scrollClass || 'is-inview',
			repeat: d.scrollRepeat !== undefined,
			offset: [inizio.trim(), fine.trim()],
			cssProgress: d.scrollCssProgress !== undefined,
			eventoProgress: d.scrollEventProgress || null,
			call: d.scrollCall || null,
			inVista: false,
			top: 0,
			altezza: 0,
		};
	}

	// Converte "40%" (della viewport) o "120" (px) in pixel
	px(valore) {
		return valore.endsWith('%') ? (parseFloat(valore) / 100) * window.innerHeight : parseFloat(valore) || 0;
	}

	misura() {
		const y = window.scrollY;
		this.elementi.forEach((o) => {
			// Misuro senza la traslazione della parallasse
			const prima = o.el.style.transform;
			o.el.style.transform = '';
			const r = o.el.getBoundingClientRect();
			o.el.style.transform = prima;
			o.top = r.top + y;
			o.altezza = r.height;
		});
		this.aggiorna();
	}

	aggiorna() {
		const y = window.scrollY;
		const vh = window.innerHeight;

		this.elementi.forEach((o) => {
			const inizio = this.px(o.offset[0]);
			const fine = this.px(o.offset[1]);
			// Progresso: 0 quando il bordo alto entra dal basso (+offset), 1 quando il bordo basso esce in alto (-offset)
			const da = o.top - vh + inizio;
			const a = o.top + o.altezza - fine;
			const progresso = Math.min(1, Math.max(0, (y - da) / (a - da)));
			const dentro = y > da && y < a;

			// Classe in vista
			if (dentro && !o.inVista) {
				o.inVista = true;
				o.el.classList.add(o.classe);
				if (o.call) this.emetti(o.call, 'enter', o.el);
			} else if (!dentro && o.inVista) {
				o.inVista = false;
				if (o.repeat) o.el.classList.remove(o.classe);
				if (o.call) this.emetti(o.call, 'leave', o.el);
			}

			// Parallasse: lo spostamento è proporzionale alla distanza dal centro della viewport
			if (o.speed !== null && !this.riduci) {
				const centroEl = o.top + o.altezza / 2;
				const distanza = y + vh / 2 - centroEl;
				o.el.style.transform = `translate3d(0, ${(distanza * o.speed * -0.25).toFixed(2)}px, 0)`;
			}

			if (o.cssProgress) o.el.style.setProperty('--progress', progresso.toFixed(4));
			if (o.eventoProgress) {
				window.dispatchEvent(new CustomEvent(o.eventoProgress, { detail: { target: o.el, progress: progresso } }));
			}
		});
	}

	emetti(nome, direzione, el) {
		window.dispatchEvent(new CustomEvent('scrollcall', { detail: { nome, direzione, el } }));
	}
}

new MiniLocomotive();

// --- Ascoltatori della pagina demo -----------------------------------------
const valore = document.querySelector('[data-progress-value]');
window.addEventListener('progressoDemo', (e) => {
	valore.textContent = e.detail.progress.toFixed(2);
});

let conteggio = 0;
const contatore = document.querySelector('[data-count]');
const ultimo = document.querySelector('[data-last]');
window.addEventListener('scrollcall', (e) => {
	if (e.detail.nome !== 'contatore') return;
	conteggio++;
	contatore.textContent = conteggio;
	ultimo.textContent = e.detail.direzione === 'enter' ? 'ultimo: ingresso (enter)' : 'ultimo: uscita (leave)';
});
