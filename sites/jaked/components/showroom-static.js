// Showroom senza WebGL: stessi dati e stessa scheda (universo, prodotto, colore, texture, taglia, borsa),
// con la fotografia ufficiale al posto del modello 3D. L'ambiente cambia comunque colore con la variante.
import { products, textureNames, universes, formatPrice, cartItem } from '../data/products.js';

export function mountStaticShowroom({ section, lang, cart, toast }) {
  const gsap = window.gsap;
  const L = () => lang();
  const q = (s) => section.querySelector(s);
  const ui = {
    giant: document.querySelector('.show__giant-in'), rail: q('.rail'), tabs: [...section.querySelectorAll('.universe [data-universe]')],
    claim: q('.universe__claim'), cat: q('.panel__cat'), name: q('.panel__name'), desc: q('.panel__desc'),
    price: q('.panel__price-v'), link: q('.panel__link'),
    sw: q('.swatches'), tx: q('.textures'), sz: q('.sizes'), texRow: q('.panel__row--tex'), add: q('.panel__add'),
  };
  const S = { universe: 'racing', product: null, variant: null, texture: null, size: null };

  function radio(container, items, current, onPick, render) {
    container.innerHTML = '';
    items.forEach((it) => {
      const b = document.createElement('button');
      b.type = 'button'; b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', String(it.key === current));
      render(b, it);
      b.addEventListener('click', () => { onPick(it.key); container.querySelectorAll('[role=radio]').forEach((x) => x.setAttribute('aria-checked', String(x === b))); });
      container.appendChild(b);
    });
  }
  function env(e) {
    gsap.to(document.documentElement, { '--s-bg': e.bg, '--s-bg2': e.bg2, '--s-fg': e.fg, '--s-accent': e.accent, '--s-muted': e.muted, duration: 0.8, ease: 'power2.inOut' });
    section.dataset.tone = e.light === 'bright' ? 'light' : 'dark';
  }
  function renderRail() {
    ui.rail.innerHTML = '';
    products.filter((p) => p.universe === S.universe).forEach((p) => {
      const li = document.createElement('li');
      li.innerHTML = `<button class="rail__btn" data-id="${p.id}" aria-pressed="${p === S.product}"><span class="rail__cat mono">${p.cat[L()]}</span><span class="rail__name">${p.name[L()]}</span></button>`;
      li.firstChild.addEventListener('click', () => select(p.id));
      ui.rail.appendChild(li);
    });
  }
  function select(id) {
    const p = products.find((x) => x.id === id);
    if (!p) return;
    if (p.universe !== S.universe) { S.universe = p.universe; tabs(); }
    S.product = p; S.variant = p.colors[0]; S.texture = p.textures[0]; S.size = p.sizes.length === 1 ? p.sizes[0] : null;
    ui.cat.textContent = p.cat[L()]; ui.name.textContent = p.name[L()]; ui.desc.textContent = p.desc[L()];
    ui.giant.textContent = p.giant;
    ui.price.textContent = formatPrice(p.price, L()); ui.link.href = p.url;
    radio(ui.sw, p.colors.map((c) => ({ key: c.id, c })), S.variant.id, (k) => { S.variant = p.colors.find((c) => c.id === k); env(S.variant.env); }, (b, it) => {
      b.className = 'swatch'; b.style.setProperty('--c', it.c.hex); b.style.setProperty('--c2', it.c.hex2 || it.c.hex); b.setAttribute('aria-label', it.c.name); b.title = it.c.name;
    });
    radio(ui.tx, p.textures.map((t) => ({ key: t })), S.texture, (k) => { S.texture = k; }, (b, it) => { b.className = 'chip'; b.textContent = textureNames[it.key][L()]; });
    ui.texRow.hidden = p.textures.length < 2;
    radio(ui.sz, p.sizes.map((s) => ({ key: s })), S.size, (k) => { S.size = k; }, (b, it) => { b.className = 'size'; b.textContent = it.key; });
    env(S.variant.env);
    renderRail();
  }
  function tabs() {
    ui.tabs.forEach((t) => t.setAttribute('aria-selected', String(t.dataset.universe === S.universe)));
    ui.claim.textContent = universes[S.universe].claim[L()];
    section.classList.toggle('is-swimming', S.universe === 'swimming');
  }
  function setUniverse(u) { S.universe = u; tabs(); select(products.find((p) => p.universe === u).id); }

  ui.tabs.forEach((t) => t.addEventListener('click', () => setUniverse(t.dataset.universe)));
  ui.add.addEventListener('click', () => {
    if (!S.size) { toast(L() === 'en' ? 'Choose a size first' : 'Scegli prima una taglia'); ui.sz.querySelector('button')?.focus(); return; }
    cart.add(cartItem(S, L()));
  });
  tabs(); select(products[0].id);
  const noop = () => {};
  return { select, setUniverse, relabel: () => select(S.product.id), setEntry: noop, setExit: noop, setActive: noop, state: S };
}
