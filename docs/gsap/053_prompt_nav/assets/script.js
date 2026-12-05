// 053 · Prompt Nav
// Navigazione "a conversazione" senza AI: richieste suggerite o testo libero vengono tradotti
// in un filtro per parole chiave. La risposta si scrive da sola, la griglia si riordina con FLIP
// e la pagina scorre fino al primo risultato.
gsap.registerPlugin(ScrollTrigger);

const lenis = new Lenis({ lerp: 0.1 });
lenis.on('scroll', ScrollTrigger.update);
gsap.ticker.add(t => lenis.raf(t * 1000));
gsap.ticker.lagSmoothing(0);

const cards = [...document.querySelectorAll('.card')];
const chips = [...document.querySelectorAll('.chip')];
const typed = document.querySelector('.guide__typed');
const empty = document.querySelector('.grid__empty');
const form = document.querySelector('.ask');
const input = document.querySelector('.ask__input');

// vocabolario: parole dell'utente → etichette dei progetti
const SYNONYMS = {
	giocoso: ['giocoso', 'gioco', 'divertente', 'fun', 'ironico', 'giocare'],
	'3d': ['3d', 'webgl', 'tridimensionale', 'volume', 'three'],
	video: ['video', 'film', 'movimento', 'clip'],
	tipografia: ['tipografia', 'testo', 'font', 'lettere', 'caratteri'],
	editoriale: ['editoriale', 'rivista', 'racconto', 'storia'],
	interattivo: ['interattivo', 'interazione', 'esperienza'],
	recenti: ['recenti', 'recente', 'nuovo', 'nuovi', 'ultimi', 'ultimo'],
	tutto: ['tutto', 'tutti', 'reset', 'mostra tutto'],
};

const REPLIES = {
	giocoso: n => `Ecco ${n} progetti dal tono giocoso: interazioni leggere e un po' di ironia.`,
	'3d': n => `Ho tenuto solo i ${n} lavori con scene in 3D in tempo reale.`,
	video: n => `${n} progetti in cui il video guida il racconto.`,
	tipografia: n => `${n} progetti dove le lettere sono protagoniste.`,
	editoriale: n => `${n} progetti editoriali, da leggere con calma.`,
	interattivo: n => `${n} esperienze da toccare e provare.`,
	recenti: n => `Questi sono i ${n} lavori degli ultimi due anni.`,
	tutto: n => `Tutti i ${n} progetti, dal più recente.`,
};

function interpret(text) {
	const q = text.toLowerCase().trim();
	if (!q) return null;
	const year = q.match(/20\d\d/);
	if (year) return { key: 'anno', year: year[0] };
	for (const [key, words] of Object.entries(SYNONYMS)) {
		if (words.some(w => q.includes(w))) return { key };
	}
	return { key: 'nessuno', raw: q };
}

function matches(card, intent) {
	const tags = card.dataset.tags.split(' ');
	const year = +card.dataset.year;
	switch (intent.key) {
		case 'tutto': return true;
		case 'recenti': return year >= 2025;
		case 'anno': return year === +intent.year;
		case 'nessuno': return false;
		default: return tags.includes(intent.key);
	}
}

// --- Risposta digitata carattere per carattere
let typeTween;
function typeReply(text) {
	typeTween?.kill();
	const state = { n: 0 };
	typed.textContent = '';
	typeTween = gsap.to(state, {
		n: text.length,
		duration: Math.min(text.length * 0.022, 1.6),
		ease: 'none',
		onUpdate: () => { typed.textContent = text.slice(0, Math.round(state.n)); },
	});
}

// --- FLIP: misuro, cambio il layout, rimisuro e animo la differenza
function applyFilter(intent) {
	const first = new Map(cards.map(c => [c, c.getBoundingClientRect()]));
	const wasHidden = new Map(cards.map(c => [c, c.classList.contains('is-hidden')]));
	const hits = [];
	cards.forEach(c => {
		const ok = matches(c, intent);
		c.classList.toggle('is-hidden', !ok);
		c.classList.toggle('is-hit', ok && intent.key !== 'tutto');
		if (ok) hits.push(c);
	});
	empty.hidden = hits.length > 0;

	hits.forEach(c => {
		const last = c.getBoundingClientRect();
		if (wasHidden.get(c)) {
			gsap.fromTo(c, { opacity: 0, scale: 0.9, y: 30 }, { opacity: 1, scale: 1, y: 0, duration: 0.7, ease: 'power3.out', clearProps: 'transform,opacity' });
			return;
		}
		const f = first.get(c);
		gsap.fromTo(c,
			{ x: f.left - last.left, y: f.top - last.top },
			{ x: 0, y: 0, duration: 0.8, ease: 'power3.inOut', clearProps: 'transform' });
	});

	ScrollTrigger.refresh();
	return hits;
}

function ask(text) {
	const intent = interpret(text);
	if (!intent) return;
	const hits = applyFilter(intent);
	let reply;
	if (intent.key === 'anno') reply = hits.length ? `${hits.length} progetti del ${intent.year}.` : `Nessun progetto del ${intent.year}.`;
	else if (intent.key === 'nessuno') reply = `Non ho trovato "${intent.raw}". Prova con 3D, video, tipografia o un anno.`;
	else reply = REPLIES[intent.key](hits.length);
	typeReply(reply);

	chips.forEach(c => c.classList.toggle('is-active', c.dataset.q === intent.key));

	// scorro fino al primo risultato (su mobile la griglia sta sotto la guida)
	if (hits[0]) {
		setTimeout(() => lenis.scrollTo(hits[0], { offset: -90, duration: 1.2 }), 350);
	}
}

chips.forEach(chip => chip.addEventListener('click', () => ask(chip.dataset.q)));
form.addEventListener('submit', e => {
	e.preventDefault();
	ask(input.value);
	input.blur();
});

// ingresso
gsap.from(cards, { opacity: 0, y: 40, duration: 0.9, ease: 'power3.out', stagger: 0.06, delay: 0.1 });
