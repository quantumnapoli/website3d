// Scrive index.html e le sei pagine gusti/<id>/index.html partendo da gusti.js, così testi e ingredienti
// stanno in un posto solo. Uso: node sites/manteca/tools/genera.mjs   (la cartella tools/ non viene pubblicata)
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { GUSTI } from '../gusti.js';

const SITO = join(dirname(fileURLToPath(import.meta.url)), '..');
const per = (id) => GUSTI.find((g) => g.id === id);
const DIM = { fragola: 643, albicocca: 609, menta: 570, fico: 492, nocciola: 662, fondente: 535 };
const freccia = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 10h12M11 5l5 5-5 5" fill="none" stroke="currentColor" stroke-width="2.2"/></svg>';
const giu = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 3v13M4 10l6 6 6-6" fill="none" stroke="currentColor" stroke-width="2.2"/></svg>';
// bordo che cola, usato tra una sezione e l'altra
const cola = (colore) => `<svg class="cola" viewBox="0 0 1200 80" preserveAspectRatio="none" aria-hidden="true" style="color:${colore}"><path fill="currentColor" d="M0 0H1200V22C1186 24 1180 30 1170 30 1156 30 1152 20 1138 22 1122 25 1126 58 1110 58 1095 58 1099 26 1082 23 1052 17 1032 32 1002 30 984 29 986 44 972 44 958 44 960 27 940 25 912 22 902 36 884 36 868 36 872 78 854 78 836 78 842 32 822 28 790 21 772 34 742 32 726 31 728 50 714 50 700 50 703 28 684 26 650 22 630 36 602 34 584 33 588 66 570 66 553 66 558 30 538 27 508 22 490 34 462 32 446 31 446 42 434 42 421 42 424 27 404 25 372 21 356 36 330 35 312 34 318 72 300 72 283 72 288 31 268 28 236 23 220 33 194 32 178 31 182 52 168 52 154 52 158 28 138 26 106 22 92 34 66 33 50 32 52 46 40 46 28 46 30 26 0 24Z"/></svg>`;
const cono = (g, r, cls = '', extra = '') => `<img class="${cls}" src="${r}media/cono-${g.id}.webp" width="${DIM[g.id]}" height="1400" alt="" decoding="async"${extra}>`;

const guscio = ({ r, titolo, desc, pagina, gusto = '', tema, corpo }) => `<!doctype html>
<html lang="it">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${titolo}</title>
  <meta name="description" content="${desc}">
  <meta name="robots" content="noindex">
  <meta name="theme-color" content="${tema}">
  <meta property="og:title" content="${titolo}">
  <meta property="og:image" content="${r}media/thumb.jpg">
  <link rel="icon" href="data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'><rect width='64' height='64' rx='14' fill='%23f4ead8'/><circle cx='32' cy='23' r='15' fill='%23d92f47'/><path d='M17 28h30L32 60z' fill='%23d9a05b'/></svg>">
  <link rel="preload" href="${r}fonts/fraunces.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="preload" href="${r}fonts/manrope.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="stylesheet" href="${r}_shared/engine/base.css">
  <link rel="stylesheet" href="${r}style.css">
  <noscript><style>.loader{display:none}</style></noscript>
  <script src="${r}_shared/vendor/gsap.min.js" defer></script>
  <script src="${r}_shared/vendor/ScrollTrigger.min.js" defer></script>
  <script src="${r}_shared/vendor/lenis.min.js" defer></script>
  <script type="module" src="${r}main.js"></script>
</head>
<body data-pagina="${pagina}" data-gusto="${gusto}">
  <a class="skip" href="#contenuto">Vai al contenuto</a>

  <div class="loader" id="loader" aria-hidden="true">
    <p class="loader__nome">manteca</p>
    <p class="loader__msg">Gelateria artigianale</p>
    <div class="loader__bar"><i id="ldBar"></i></div>
  </div>

  <!-- onda di gelato (WebGL): #gl sta tra lo sfondo e i contenuti, #velo sopra tutto nei passaggi di pagina -->
  <canvas id="gl" class="onda" aria-hidden="true"></canvas>
  <canvas id="velo" class="onda" aria-hidden="true"></canvas>
  <div id="volo" aria-hidden="true"></div>
  <p class="sr-only" id="annuncio" aria-live="polite"></p>

  <header class="nav" id="nav">
    <a class="nav__logo" href="${r}" data-inizio aria-label="Manteca, gelateria artigianale: pagina iniziale"><b>manteca</b><span>Gelateria artigianale</span></a>
    <button class="nav__menu" id="menu" type="button" aria-expanded="false" aria-controls="voci">Menu</button>
    <nav class="nav__voci" id="voci" aria-label="Menu principale">
      <a href="${r}#gusti">I gusti</a>
      <a href="${r}#come">Come lo facciamo</a>
      <a href="${r}#formati">Cono, coppetta, vaschetta</a>
      <a class="nav__cta" href="${r}#dove">Vieni a trovarci</a>
    </nav>
  </header>

  <div id="vista">
${corpo}
  </div>
</body>
</html>
`;

const nota = '<p class="concept-note">Sito dimostrativo: Manteca è una gelateria di fantasia. Gusti, ingredienti e allergeni sono esempi. Le immagini di coni e ingredienti sono generate, non sono foto di prodotti in vendita. Font Fraunces e Manrope (SIL Open Font License).</p>';

/* ─────────────── home ─────────────── */
const home = guscio({
  r: './', pagina: 'home', tema: '#f4ead8',
  titolo: 'Manteca, gelateria artigianale: gelato con ingredienti di stagione',
  desc: 'Manteca, gelateria artigianale (sito dimostrativo): sei gusti di stagione, dalla fragola di aprile al fondente di gennaio, in cono, coppetta o vaschetta.',
  corpo: `    <div class="sfondo" id="sfondo" aria-hidden="true"><p class="sfondo__w" id="parola"></p></div>
    <div class="piano piano--dietro" id="dietro" aria-hidden="true"></div>
    <div class="piano piano--davanti" id="davanti" aria-hidden="true"></div>
    <main id="contenuto">
      <div class="binario" id="binario">
        <section class="hero" id="inizio" aria-label="Manteca, gelateria artigianale">
          <div class="hero__testo">
            <h1>Gelato artigianale con ingredienti di stagione</h1>
            <p>Sei gusti, dalla fragola di aprile al cioccolato fondente di gennaio. In cono, coppetta o vaschetta.</p>
            <p class="hero__azioni"><a class="btn" href="#gusti">Scopri i gusti ${giu}</a><a class="link" href="#dove">Vieni a trovarci</a></p>
          </div>
          <div class="hero__coni" id="ventaglio">
${GUSTI.map((g) => `            <a href="gusti/${g.id}/" data-k="${g.id}" aria-label="Gelato ${g.prep}: apri la pagina">${cono(g, './')}</a>`).join('\n')}
          </div>
        </section>
        <section class="gusti" id="gusti" aria-label="I gusti">
          <div class="gusti__palco" id="palco">
${GUSTI.map((g, i) => `            <article class="gusto" data-i="${i}" style="--ink:${g.ink};--bg:${g.bg};--forte:${g.forte}">
              <p class="gusto__mese">${g.mese}<span>${g.base}</span></p>
              <h2>${g.nome}</h2>
              <p class="gusto__riga">${g.riga}</p>
              <a class="btn" href="gusti/${g.id}/" data-k="${g.id}">Scopri ${g.art} ${freccia}</a>
            </article>`).join('\n')}
            <ol class="mesi" id="mesi" aria-label="Vai a un gusto">
${GUSTI.map((g, i) => `              <li><button type="button" data-i="${i}" aria-label="${g.nome}, ${g.mese}"><i style="background-image:url(media/macro-${g.id}.webp)"></i><span>${g.mese.slice(0, 3)}</span></button></li>`).join('\n')}
            </ol>
          </div>
        </section>
      </div>

      <section class="vetrina" id="vetrina" aria-labelledby="tVetrina">
        <h2 id="tVetrina">Tutti i gusti</h2>
        <ul class="vaschette">
${GUSTI.map((g) => `          <li><a class="carta" href="gusti/${g.id}/" data-k="${g.id}" style="--bg:${g.bg};--ink:${g.ink}">
            <span class="carta__gelato" style="background-image:url(media/macro-${g.id}.webp)"></span>
            ${cono(g, './', 'carta__cono', ' loading="lazy"')}
            <span class="carta__nome"><b>${g.nome}</b><small>${g.mese}, ${g.base.toLowerCase()}</small></span>
          </a></li>`).join('\n')}
        </ul>
      </section>

      <section class="come" id="come" aria-labelledby="tCome">
        <div class="come__fermo">
          <div class="come__testo">
            <h2 id="tCome">Come lo facciamo</h2>
            <ol class="passi">
              <li><b>Si prepara la frutta</b><span>La laviamo, la tagliamo e la frulliamo. Per le creme si parte da latte e panna.</span></li>
              <li><b>Si fa la miscela</b><span>Frutta e zucchero si mescolano. Qui il gelato è ancora un liquido freddo.</span></li>
              <li><b>Si manteca</b><span>Una pala gira la miscela mentre gela: entra un po’ d’aria e il gelato diventa cremoso. Questo è mantecare.</span></li>
              <li><b>Si serve</b><span>Va in vetrina a circa 13 gradi sotto zero e si serve con la spatola.</span></li>
            </ol>
          </div>
          <div class="vasca" id="vasca" aria-hidden="true">
            <canvas id="vascaGl"></canvas>
            <i class="vasca__pala" id="pala"></i>
            ${['fragola', 'fragola-meta', 'fragola', 'fragola-meta', 'fragola'].map((n) => `<img class="vasca__f" src="media/i-${n}.webp" alt="" loading="lazy">`).join('')}
          </div>
        </div>
      </section>

      <section class="formati" id="formati" aria-labelledby="tFormati">
        ${cola('#4a1220')}
        <h2 id="tFormati">Cono, coppetta o vaschetta</h2>
        <div class="formati__tre">
          <article class="formato">
            <div class="formato__img formato__img--coni">${cono(per('nocciola'), './', '', ' loading="lazy"')}${cono(per('menta'), './', '', ' loading="lazy"')}${cono(per('albicocca'), './', '', ' loading="lazy"')}</div>
            <h3>Cono</h3><p>Cialda classica, al cacao, nera o con il bordo di cioccolato.</p>
          </article>
          <article class="formato">
            <div class="formato__img formato__img--coppetta"><span class="palla palla--menta"></span><span class="palla palla--fragola"></span><svg viewBox="0 0 300 190" aria-hidden="true"><defs><linearGradient id="cg" x1="0" x2="1"><stop offset="0" stop-color="#e3cfae"/><stop offset=".22" stop-color="#fffaf0"/><stop offset=".7" stop-color="#f7ead2"/><stop offset="1" stop-color="#cdb48e"/></linearGradient><clipPath id="cc"><path d="M12 14Q150 44 288 14L256 170Q150 192 44 170Z"/></clipPath></defs><g clip-path="url(#cc)"><rect width="300" height="190" fill="url(#cg)"/><path d="M0 104Q150 136 300 104V200H0Z" fill="#d92f47" opacity=".94"/><path d="M0 104Q150 136 300 104V200H0Z" fill="url(#cg)" opacity=".22" style="mix-blend-mode:multiply"/><text x="150" y="98" text-anchor="middle" class="cup">manteca</text></g><path d="M12 14Q150 44 288 14" fill="none" stroke="#fffdf8" stroke-width="9" stroke-linecap="round"/><path d="M12 19Q150 49 288 19" fill="none" stroke="#b99b70" stroke-opacity=".45" stroke-width="1.5"/></svg></div>
            <h3>Coppetta</h3><p>Due gusti vicini, da mangiare con la paletta.</p>
          </article>
          <article class="formato">
            <div class="formato__img formato__img--vaschetta"><div class="vaschetta"><i style="background-image:url(media/macro-fragola.webp)"></i><i style="background-image:url(media/macro-nocciola.webp)"></i><i style="background-image:url(media/macro-fondente.webp)"></i></div></div>
            <h3>Vaschetta</h3><p>Più gusti insieme, da portare a casa.</p>
          </article>
        </div>
      </section>

      <section class="dove" id="dove" aria-labelledby="tDove">
        <div class="dove__testo">
          <h2 id="tDove">Vieni a trovarci</h2>
          <p>Scegli un gusto e te lo teniamo da parte al banco.</p>
          <form class="ordine" id="ordine">
            <fieldset><legend class="sr-only">Scegli il gusto</legend>
              <div class="ordine__gusti">${GUSTI.map((g, i) => `<label><input type="radio" name="gusto" value="${g.id}"${i ? '' : ' checked'}><span><i style="background-image:url(media/macro-${g.id}.webp)"></i>${g.id === 'fondente' ? 'Fondente' : g.id === 'menta' ? 'Menta' : g.nome}</span></label>`).join('')}</div>
            </fieldset>
            <button class="btn" type="submit">Prova la prenotazione</button>
            <p class="ordine__esito" id="esito" role="status">Pulsante dimostrativo: non inviamo nessun dato.</p>
          </form>
          <dl class="dove__dati"><div><dt>Indirizzo</dt><dd>Qui va quello della gelateria</dd></div><div><dt>Orari</dt><dd>Qui vanno i giorni e le ore di apertura</dd></div></dl>
        </div>
        <div class="dove__cono" id="doveCono" aria-hidden="true">${cono(per('fragola'), './', '', ' loading="lazy"')}</div>
        <div class="dove__gelato" id="doveGelato" aria-hidden="true" style="background-image:url(media/macro-fragola.webp)"></div>
      </section>
    </main>
    <footer class="foot">${nota}</footer>`,
});
writeFileSync(join(SITO, 'index.html'), home);

/* ─────────────── pagine dei gusti ─────────────── */
const scene = {
  fragola: (r) => `<div class="mo mo--taglio"><img class="mo__intera" src="${r}media/i-fragola.webp" alt=""><img class="mo__a" src="${r}media/i-fragola-meta.webp" alt=""><img class="mo__b" src="${r}media/i-fragola-meta.webp" alt=""><i class="mo__lama"></i></div>`,
  albicocca: (r) => `<div class="mo mo--sciroppo"><img src="${r}media/i-albicocca.webp" alt=""><img src="${r}media/i-albicocca-meta.webp" alt=""><svg viewBox="0 0 400 520" aria-hidden="true"><defs><linearGradient id="sg" gradientUnits="userSpaceOnUse" x1="191" x2="209"><stop offset="0" stop-color="#ffd27a"/><stop offset=".35" stop-color="#ff9d1c"/><stop offset="1" stop-color="#c65a00"/></linearGradient></defs><radialGradient id="sc" cx=".35" cy=".25" r=".8"><stop offset="0" stop-color="#fff0b8"/><stop offset=".18" stop-color="#ffc04a"/><stop offset=".6" stop-color="#f08a0c"/><stop offset="1" stop-color="#b85400"/></radialGradient><g transform="rotate(-24 200 520)"><ellipse class="mo__cuore" cx="205" cy="522" rx="86" ry="44" fill="url(#sc)"/></g><path class="mo__filo" d="M200 -20V515" stroke="url(#sg)" stroke-width="17" stroke-linecap="round" fill="none"/></svg></div>`,
  menta: (r) => `<div class="mo mo--foglie"><i class="mo__latte"></i>${Array.from({ length: 7 }, () => `<img src="${r}media/i-menta.webp" alt="">`).join('')}</div>`,
  fico: (r) => `<div class="mo mo--apre"><img class="mo__intera" src="${r}media/i-fico.webp" alt=""><img class="mo__a" src="${r}media/i-fico-meta.webp" alt=""><img class="mo__b" src="${r}media/i-fico-meta.webp" alt=""></div>`,
  nocciola: (r) => `<div class="mo mo--rotola"><i class="mo__strada"></i>${Array.from({ length: 26 }, () => '<b></b>').join('')}<img src="${r}media/i-nocciola-guscio.webp" alt=""></div>`,
  fondente: (r) => `<div class="mo mo--spezza"><i class="mo__pozza"></i><div class="mo__blocco">${Array.from({ length: 9 }, () => `<i style="background-image:url(${r}media/i-cioccolato.webp)"></i>`).join('')}</div></div>`,
};
GUSTI.forEach((g, i) => {
  const r = '../../';
  const pre = GUSTI[(i + GUSTI.length - 1) % GUSTI.length], suc = GUSTI[(i + 1) % GUSTI.length];
  const html = guscio({
    r, pagina: 'gusto', gusto: g.id, tema: g.bg,
    titolo: `Gelato ${g.prep}, Manteca gelateria artigianale`,
    desc: `${g.riga} Un gusto di Manteca, gelateria artigianale (sito dimostrativo).`,
    corpo: `    <main id="contenuto" class="scheda" style="--bg:${g.bg};--ink:${g.ink};--word:${g.word};--forte:${g.forte}">
      <div class="gbin" id="gbin">
        <div class="gbin__fermo">
          <p class="gparola" id="gparola" aria-hidden="true">${g.parola}</p>
          <div class="ginizio" id="ginizio">
            <p class="gusto__mese">${g.mese}<span>${g.base}</span></p>
            <h1 tabindex="-1">Gelato ${g.prep}</h1>
            <p>${g.riga}</p>
            <a class="link" href="#fatto">Com’è fatto ${giu}</a>
          </div>
          <div class="gcono" id="gcono" aria-hidden="true">${cono(g, r)}</div>
          <section class="esploso" id="esploso" aria-labelledby="tFatto">
            <h2 id="tFatto">Com’è fatto</h2>
            <svg class="esploso__fili" id="fili" aria-hidden="true">${g.parti.map(() => '<g><path/><circle r="5"/></g>').join('')}</svg>
            <ul>
${g.parti.map((p, j) => `              <li class="parte parte--${j}" data-px="${p.p[0]}" data-py="${p.p[1]}">${p.img ? `<img src="${r}media/i-${p.img}.webp" alt="">` : ''}<b>${p.t}</b><span>${p.d}</span></li>`).join('\n')}
            </ul>
          </section>
        </div>
        <span class="ancora" id="fatto"></span>
      </div>

      <section class="momento" aria-labelledby="tMomento">
        <div class="momento__fermo">
          <div class="momento__testo">
            <h2 id="tMomento">${g.momento}</h2>
            <p>${g.racconto}</p>
          </div>
          <div class="momento__scena" id="momento" data-tipo="${g.id}" aria-hidden="true">${scene[g.id](r)}</div>
        </div>
      </section>

      <section class="sapore">
        ${cola(g.bg)}
        <div class="sapore__due">
          <div>
            <h2>Che sapore ha</h2>
            <ul class="sapore__lista">${g.sapore.map((s) => `<li>${s}</li>`).join('')}</ul>
          </div>
          <dl class="dati">
            <div><dt>Quando</dt><dd>${g.mese}</dd></div>
            <div><dt>Tipo</dt><dd>${g.base === 'Sorbetto' ? 'Sorbetto, senza latte' : 'Crema, con latte e panna'}</dd></div>
            <div><dt>Ingredienti</dt><dd>${g.ingredienti.join(', ')}</dd></div>
            <div><dt>Il nostro cono</dt><dd>${g.cono}</dd></div>
            <div><dt>Allergeni</dt><dd>${g.allergeni} <small>Esempio dimostrativo, ricavato solo dagli ingredienti scritti qui. Per la cialda e le salse chiedi sempre al banco.</small></dd></div>
          </dl>
        </div>
        <h2 class="con__t">Sta bene con</h2>
        <div class="con">
${g.con.map(([id, t]) => { const o = per(id); return `          <a class="carta carta--larga" href="../${o.id}/" data-k="${o.id}" style="--bg:${o.bg};--ink:${o.ink}">
            <span class="carta__gelato" style="background-image:url(${r}media/macro-${o.id}.webp)"></span>
            ${cono(o, r, 'carta__cono', ' loading="lazy"')}
            <span class="carta__nome"><b>${o.nome}</b><small>${t}</small></span>
          </a>`; }).join('\n')}
        </div>
      </section>

      <nav class="altri" aria-label="Altri gusti">
        <a class="altro altro--pre" href="../${pre.id}/" data-k="${pre.id}" style="--bg:${pre.bg};--ink:${pre.ink}"><span>Gusto precedente</span><b>${pre.nome}</b>${cono(pre, r, '', ' loading="lazy"')}</a>
        <a class="altro altro--suc" href="../${suc.id}/" data-k="${suc.id}" style="--bg:${suc.bg};--ink:${suc.ink}"><span>Gusto successivo</span><b>${suc.nome}</b>${cono(suc, r, '', ' loading="lazy"')}</a>
        <a class="altri__tutti" href="${r}#vetrina">Tutti i gusti</a>
      </nav>
    </main>
    <footer class="foot">${nota}</footer>`,
  });
  mkdirSync(join(SITO, 'gusti', g.id), { recursive: true });
  writeFileSync(join(SITO, 'gusti', g.id, 'index.html'), html);
});
console.log('Scritte 7 pagine');
