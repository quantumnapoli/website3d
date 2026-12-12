// VISCERA — editor del DNA: tre cursori veri (Struttura, Crescita, Luminosità), mutazione casuale e la
// sequenza di basi che codifica i tre valori. I cursori scrivono nel genoma; l'organismo lo legge a ogni
// quadro e ricalcola l'albero delle cellule: la geometria cambia davvero, non c'è un'animazione preparata.
import { GENES, sequence, structureName } from './genome.js';

const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export function createEditor(genome) {
  const form = document.querySelector('[data-genome]');
  if (!form) return { attach() {}, update() {}, sequence: () => '' };
  form.addEventListener('submit', (e) => e.preventDefault());
  const inputs = {}, outs = {};
  for (const g of GENES) {
    inputs[g] = form.querySelector(`[data-gene="${g}"]`);
    outs[g] = form.querySelector(`[data-out="${g}"]`);
  }
  const rows = [...form.querySelectorAll('[data-strand]')];
  const mutate = form.querySelector('[data-mutate]');
  const reset = form.querySelector('[data-reset]');
  let cellsShown = -1, organismRef = null;

  // 18 basi per filamento: inizio (3) + tre geni da 4 + stop (3)
  const groups = ['start', 'structure', 'growth', 'luminosity', 'stop'];
  const sizes = [3, 4, 4, 4, 3];
  const spans = rows.map((row) => {
    row.textContent = '';
    const list = [];
    groups.forEach((name, gi) => {
      const grp = document.createElement('span');
      grp.className = `seq__g seq__g--${name}`;
      for (let i = 0; i < sizes[gi]; i++) { const b = document.createElement('span'); b.className = 'seq__b'; b.textContent = '·'; grp.appendChild(b); list.push(b); }
      row.appendChild(grp);
    });
    return list;
  });

  function setBases(list, text) {
    for (let i = 0; i < list.length; i++) {
      if (list[i].textContent === text[i]) continue;
      list[i].textContent = text[i];
      // la base cambiata si riaccende (solo opacità)
      list[i].classList.remove('is-new');
      void list[i].offsetWidth;
      list[i].classList.add('is-new');
    }
  }

  function render() {
    const v = genome.values;
    const s = sequence(v);
    if (spans[0]) setBases(spans[0], s.strand);
    if (spans[1]) setBases(spans[1], s.complement);
    const st = `${structureName(v.structure)} · ${Math.round(v.structure * 100)}`;
    outs.structure.textContent = st;
    inputs.structure.setAttribute('aria-valuetext', st);
    const lu = `${Math.round(v.luminosity * 100)}%`;
    outs.luminosity.textContent = lu;
    inputs.luminosity.setAttribute('aria-valuetext', lu);
    for (const g of GENES) {
      const val = String(Math.round(v[g] * 100));
      if (inputs[g].value !== val) inputs[g].value = val;
      inputs[g].style.setProperty('--f', v[g].toFixed(3));
    }
  }

  for (const g of GENES) {
    inputs[g].addEventListener('input', () => genome.set(g, Number(inputs[g].value) / 100));
  }
  genome.on(render);

  function tweenTo(target) {
    const gs = window.gsap;
    if (reduced || !gs) { for (const g of GENES) genome.set(g, target[g]); return; }
    const o = { ...genome.values };
    gs.to(o, { ...target, duration: 0.9, ease: 'power2.inOut', onUpdate: () => { for (const g of GENES) genome.set(g, o[g]); } });
  }
  if (mutate) mutate.addEventListener('click', () => {
    // valori nuovi lontani da quelli attuali: una mutazione si deve vedere
    const next = {};
    for (const g of GENES) {
      let v = Math.random();
      if (Math.abs(v - genome.values[g]) < 0.25) v = (v + 0.5) % 1;
      next[g] = Math.round(v * 100) / 100;
    }
    tweenTo(next);
  });
  if (reset) reset.addEventListener('click', () => tweenTo({ structure: 0.1, growth: 0.78, luminosity: 0.55 }));

  render();

  return {
    attach({ organism }) { organismRef = organism; },
    /** Lettura viva del gene crescita: il numero di cellule che l'organismo ha davvero in questo quadro. */
    update(organism) {
      const n = organism.debug.cells;
      if (n === cellsShown) return;
      cellsShown = n;
      const txt = `${n} ${n === 1 ? 'cellula' : 'cellule'}`;
      outs.growth.textContent = txt;
      inputs.growth.setAttribute('aria-valuetext', txt);
    },
    sequence: () => sequence(genome.values).strand,
    get organism() { return organismRef; },
  };
}
