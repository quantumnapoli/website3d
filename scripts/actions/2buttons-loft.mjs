// Azioni di verifica per Two Buttons — The Loft: navigazione con pin, click 3D, tastiera, menu, Esc,
// e le interazioni di ogni area (bottoni del mood, biliardo del metodo, portfolio, cabinato con tuffo nello schermo, flipper giocabile, barman, ologramma).
export default async function (page, shot, ok) {
  const active = () => page.evaluate(() => window.__loft.STOPS[window.__loft.nav.active]?.id || null);
  const wait = (ms) => page.waitForTimeout(ms);
  // attende che la camera arrivi nell'area (col rendering software i voli rallentano), poi lascia aprire il pannello
  const arrive = async (id, extra = 600) => {
    await page.waitForFunction((id) => { const L = window.__loft; return !L.nav.flight && L.STOPS[L.nav.active]?.id === id; }, id, { timeout: 20000 }).catch(() => {});
    await wait(extra);
  };
  const click3D = async (path, dy = 0) => {
    const at = () => page.evaluate(([path, dy]) => {
      let o = window.__loft.zones;
      for (const k of path) o = o[k];
      return window.__loft.screenOf(o, dy);
    }, [path, dy]);
    // si clicca solo a camera ferma (dopo un volo o un avvicinamento il punto si sposta)
    // (col rendering software va a circa un frame al secondo: servono due letture ferme a 1,2 s di distanza)
    let xy = await at(), still = 0;
    for (let i = 0; i < 40 && still < 2; i++) {
      await wait(1200);
      const nx = await at();
      still = Math.hypot(nx[0] - xy[0], nx[1] - xy[1]) < 1.5 ? still + 1 : 0;
      xy = nx;
    }
    await page.mouse.click(xy[0], xy[1]);
    return xy;
  };

  // col rendering software i frame sono lenti: gsap segue il tempo reale invece di rallentare
  await page.evaluate(() => window.gsap?.ticker.lagSmoothing(0));
  // vista d'insieme → clic sul 4 dipinto sul pavimento (Guglielmo, la strategia)
  await page.evaluate(() => window.__exp.seek(0));
  await page.waitForFunction(() => { const L = window.__loft; return !L.nav.flight && L.floorNums[3].material.opacity > 0.6; }, null, { timeout: 60000 }).catch(() => {});
  ok('i numeri delle aree sono dipinti sul pavimento (1-9, bagno e console compresi)', await page.evaluate(() => window.__loft.floorNums.map((m) => m.userData.area).join() === 'mind,bath,make,strategy,work,lab,method,dj,bar' && !document.querySelector('.pin')));
  const n4 = await page.evaluate(() => window.__loft.screenOf(window.__loft.floorNums[3]));
  await page.mouse.click(n4[0], n4[1]);
  await arrive('strategy');
  ok('il numero a pavimento porta la camera nell’area', (await active()) === 'strategy', await active());
  await shot('pin-strategy');

  // bottone blu sul muro (click 3D)
  await click3D(['strategy', 'buttons', 1]);
  await wait(1500);
  const mood = await page.evaluate(() => document.documentElement.dataset.mood);
  ok('il bottone blu del logo cambia il mood della stanza', mood === 'blue', mood);
  await shot('mood-blu');

  // tastiera: il tasto 7 → il metodo (ogni area ha il suo numero). Il biliardo è vero: tira l'utente (trascinando indietro sul panno o con Shoot)
  await page.keyboard.press('7');
  await arrive('method');
  ok('il tasto 7 porta al biliardo (il metodo)', (await active()) === 'method', await active());
  ok('l’etichetta in alto mostra il numero dell’area', await page.evaluate(() => document.querySelector('.js-label').textContent.startsWith('07 / 09')), await page.evaluate(() => document.querySelector('.js-label').textContent));
  const poolRest = () => page.waitForFunction(() => window.__loft.pool.ready(), null, { timeout: 30000 }).catch(() => {});
  // il passo 01 mira alla palla 1 (aiuto), poi il tiro col trascinamento: si preme vicino alla bianca e si tira indietro
  await page.click('.js-step >> nth=0');
  await wait(600);
  const aimInfo = await page.evaluate(() => { const L = window.__loft, P = L.pool; const c = P.cueWorld(); return { cue: L.screenOf(P.cue.mesh), aim: { ...P.st.aim }, guide: P.guide.visible, shots: P.st.shot }; });
  ok('il passo del metodo mira alla sua palla e mostra la traiettoria (senza tirare)', aimInfo.guide && aimInfo.shots === 0, JSON.stringify(aimInfo.aim));
  await shot('biliardo-mira');
  // il tiro: si preme dove deve andare la bianca, si tiene premuto per caricare, si lascia per tirare
  const tip = await page.evaluate(() => { const L = window.__loft, P = L.pool, c = P.cue.mesh.position; const v = c.clone(); v.x += P.st.aim.x * 0.3; v.z += P.st.aim.z * 0.3; const o = { getWorldPosition: (t) => t.copy(v) }; return L.screenOf(o); });
  await page.mouse.move(tip[0], tip[1]); await page.mouse.down();
  await wait(700);
  // la stecca non parte mai da sola: finché Guglielmo non è al suo posto resta in mano a lui
  const early = await page.evaluate(() => { const L = window.__loft; return { stick: L.pool.stickBusy(), inPlace: L.gu.inPlace(), hasCue: L.gu.st.hasCue }; });
  ok('la stecca non va da sola sul tavolo: resta in mano a Guglielmo finché non è al tiro', !early.stick || early.inPlace, JSON.stringify(early));
  await page.waitForFunction(() => window.__loft.gu.inPlace() && window.__loft.gu.st.k > 0.6, null, { timeout: 120000 }).catch(() => {});
  await wait(800);
  const pulled = await page.evaluate(() => ({ pull: window.__loft.pool.st.pull, cls: document.documentElement.classList.contains('is-aiming'), guglielmo: window.__loft.gu.st.mode !== 'seat', ring: document.querySelector('.hold')?.textContent.trim() }));
  await shot('biliardo-carica');
  await page.mouse.up();
  ok('tenere premuto sul panno carica il tiro e Guglielmo si alza per prendere la stecca', pulled.pull > 0.15 && pulled.cls && pulled.guglielmo, JSON.stringify(pulled));
  await page.waitForFunction(() => window.__loft.pool.st.shot === 1, null, { timeout: 60000 }).catch(() => {});
  ok('al rilascio la stecca colpisce e la bianca parte', await page.evaluate(() => window.__loft.pool.st.shot === 1 && (window.__loft.pool.st.moving || window.__loft.pool.ready())));
  await poolRest();
  await shot('biliardo-tiro');
  // assistito: mira a ogni palla rimasta e tira con Shoot finché le quattro mosse non sono in buca
  await page.evaluate(() => { const r = document.querySelector('.js-power'); r.value = 85; r.dispatchEvent(new Event('input')); });
  for (let k = 0; k < 8 && !(await page.evaluate(() => window.__loft.state.potted.every(Boolean))); k++) {
    // come un giocatore: a ogni tiro la palla successiva tra quelle rimaste (una palla incastrata non blocca il giro)
    const i = await page.evaluate((k) => { const left = window.__loft.state.potted.map((v, j) => (v ? -1 : j)).filter((j) => j >= 0); return left[k % left.length]; }, k);
    await page.click(`.js-step >> nth=${i}`); await wait(300);
    const before = await page.evaluate(() => window.__loft.pool.st.shot);
    await page.click('.js-shoot');
    // il tiro aspetta che Guglielmo abbia fatto il giro del tavolo e si sia piegato sulla stecca
    await page.waitForFunction((n) => window.__loft.pool.st.shot > n, before, { timeout: 120000 }).catch(() => {});
    await poolRest(); await wait(400);
  }
  const pt = await page.evaluate(() => window.__loft.state.potted);
  ok('Shoot con la mira assistita manda in buca le palle del metodo (almeno 2 su 8 tiri: la fisica è vera) e accende i passi', pt.filter(Boolean).length >= 2, pt.join(','));
  ok('i passi in buca risultano premuti', await page.evaluate(() => [...document.querySelectorAll('.js-step')].filter((b) => b.getAttribute('aria-pressed') === 'true').length === window.__loft.state.potted.filter(Boolean).length));
  await page.click('.js-rerack');
  await wait(1500);
  ok('Rack again rimette le palle', await page.evaluate(() => window.__loft.state.potted.every((v) => !v) && window.__loft.zones.method.balls.every((b) => b.visible)));
  await shot('biliardo');

  // portfolio (tasto 5): schermo e avanti
  await page.keyboard.press('5');
  await arrive('work');
  await page.click('.js-work-next');
  await wait(1800);
  const wn = await page.evaluate(() => document.querySelector('.js-work-num').textContent);
  ok('portfolio: lavoro successivo', (await active()) === 'work' && wn === '02 / 05', wn);
  await shot('portfolio');

  // esperimenti: pulsante blu del cabinato (click 3D)
  await page.keyboard.press('ArrowDown');
  await arrive('lab');
  ok('freccia giù porta all’area successiva', (await active()) === 'lab', await active());
  await click3D(['lab', 'buttons', 1]);
  await wait(2200);
  const ln = await page.evaluate(() => document.querySelector('.js-lab-num').textContent);
  ok('cabinato: il pulsante blu passa all’esperimento successivo', (await active()) === 'lab' && ln === '02 / 07', ln);
  await shot('cabinato');

  // flipper: click 3D, la camera si mette davanti al flipper e si gioca da tastiera
  await click3D(['lab', 'pinPick']);
  await page.waitForFunction(() => window.__loft.pin.st.active && window.__loft.pinCam.k > 0.95, null, { timeout: 20000 }).catch(() => {});
  await wait(600);
  const pin0 = await page.evaluate(() => ({ active: window.__loft.pin.st.active, hud: !document.querySelector('.js-pinhud').hidden, cls: document.documentElement.classList.contains('is-pin') }));
  ok('click sul flipper: si gioca davanti al flipper, con i comandi a vista', pin0.active && pin0.hud && pin0.cls, JSON.stringify(pin0));
  await page.keyboard.down('Space'); await wait(1200); await page.keyboard.up('Space');
  await wait(1500);
  await page.keyboard.down('ArrowLeft'); await page.keyboard.down('ArrowRight'); await wait(500);
  const pin1 = await page.evaluate(() => { const P = window.__loft.pin; return { playing: P.st.playing, launched: P.st.launchedAt > 0 || !P.st.inLane, flips: P.flips.map((f) => +f.a.toFixed(2)) }; });
  await shot('flipper');
  await page.keyboard.up('ArrowLeft'); await page.keyboard.up('ArrowRight');
  ok('Spazio lancia la pallina, le frecce alzano le alette', pin1.playing && pin1.flips.every((a) => a < 0.2), JSON.stringify(pin1));
  ok('il fuoco non è sul pulsante Exit (Spazio non chiude il gioco)', await page.evaluate(() => !document.activeElement?.classList.contains('js-pin-exit')));
  // il premio: superati i punti esce il biglietto della consulenza gratuita (email e telefono, Netlify Forms)
  await page.evaluate(() => { window.__loft.pin.award(3000); });
  await page.waitForFunction(() => window.__loft.tk.open, null, { timeout: 15000 }).catch(() => {});
  await wait(500);
  const tkt = await page.evaluate(() => { const f = document.querySelector('form[name="consultation"]'); return { open: window.__loft.tk.open, shown: !f.hidden, netlify: f.hasAttribute('data-netlify'), fields: ['email', 'phone', 'score', 'form-name'].every((n) => f.elements[n]), focus: document.activeElement?.name, claim: !document.querySelector('.js-claim').hidden }; });
  ok('flipper: al punteggio premio si apre il biglietto con email e telefono', tkt.open && tkt.shown && tkt.netlify && tkt.fields && tkt.focus === 'email' && tkt.claim, JSON.stringify(tkt));
  await shot('flipper-premio');
  await page.keyboard.press('Escape');
  await wait(600);
  ok('Esc chiude il biglietto e si continua a giocare', await page.evaluate(() => !window.__loft.tk.open && window.__loft.pin.st.active));
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => !window.__loft.pin.st.active && window.__loft.pinCam.k < 0.05, null, { timeout: 15000 }).catch(() => {});
  ok('Esc lascia il flipper e la camera torna al cabinato', await page.evaluate(() => !window.__loft.pin.st.active && document.querySelector('.js-pinhud').hidden));

  // click sullo schermo del cabinato: la camera entra e parte l'esperimento
  await wait(1200);
  await click3D(['lab', 'crt']);
  await wait(900);
  await shot('tuffo-schermo');
  await wait(1600);
  const pl = await page.evaluate(() => ({ open: !document.getElementById('play').hidden, src: document.querySelector('.js-play-frame').src, name: document.querySelector('.js-play-name').textContent }));
  ok('click sullo schermo: si entra nel gioco e parte l’esperimento', pl.open && pl.src.includes('netlify.app'), `${pl.name} ${pl.src}`);
  ok('il fuoco va alla barra del gioco', await page.evaluate(() => document.activeElement?.classList.contains('js-play-exit')));
  await shot('esperimento');
  await page.click('.js-play-next');
  await wait(600);
  const pn = await page.evaluate(() => document.querySelector('.js-play-num').textContent);
  ok('dentro il gioco: Next passa all’esperimento successivo', pn === '03 / 07', pn);
  await page.keyboard.press('Escape');
  await wait(1800);
  const back = await page.evaluate(() => ({ hidden: document.getElementById('play').hidden, src: document.querySelector('.js-play-frame').src, dive: window.__loft.dive.on }));
  ok('Esc esce dal gioco e la camera torna al cabinato', back.hidden && back.src === 'about:blank' && !back.dive && (await active()) === 'lab', JSON.stringify(back));
  await shot('uscita-gioco');


  // menu → Cosa facciamo, poi un tocco sull'ologramma (cambia forma) e un trascinamento (gira)
  await page.click('.js-menu');
  await wait(500);
  await page.click('.menu [data-go="make"]');
  await arrive('make');
  ok('il menu porta all’area scelta', (await active()) === 'make', await active());
  await wait(2500);
  const hp = await page.evaluate(() => window.__loft.screenOf(window.__loft.holoPick, 0));
  // la categoria di partenza è quella lasciata dal giro automatico della vista d'insieme
  const c0 = await page.evaluate(() => window.__loft.state.cat);
  const CAT = ['Esperienze di prodotto', 'Esperienze di brand', 'Esperienze culturali', 'Attivazioni digitali'];
  await page.mouse.click(hp[0], hp[1]);
  await wait(2200);
  ok('tocco sull’ologramma: cambia forma e categoria', await page.evaluate(([c, n]) => window.__loft.state.cat === c && window.__loft.holo.index === c && document.querySelector('.js-cat-name').textContent === n, [(c0 + 1) % 4, CAT[(c0 + 1) % 4]]), `${c0} → ${await page.evaluate(() => window.__loft.state.cat)}`);
  await page.mouse.move(hp[0], hp[1]); await page.mouse.down();
  for (let i = 1; i <= 6; i++) { await page.mouse.move(hp[0] - i * 45, hp[1]); await wait(60); }
  await page.mouse.up();
  await wait(1600);
  ok('trascinamento lungo sull’ologramma: forma successiva, la camera resta ferma', await page.evaluate((c) => window.__loft.state.cat === c && window.__loft.nav.active === 2, (c0 + 2) % 4), `${c0} → ${await page.evaluate(() => window.__loft.state.cat)}`);
  await shot('ologramma-anello');

  // Esc torna alla vista d'insieme; click 3D sull'area della scrivania
  await page.keyboard.press('Escape');
  await arrive('intro');
  ok('Esc torna alla vista d’insieme', (await active()) === 'intro', await active());
  await click3D(['mind', 'proxy']);
  await arrive('mind');
  ok('click 3D su un’area nella vista d’insieme', (await active()) === 'mind', await active());
  await page.click('.js-run');
  await wait(800);
  await shot('mind-run');
  const hash = await page.evaluate(() => location.hash);
  ok('ogni area ha il suo indirizzo', hash === '#mind', hash);

  // Massimo: tenendo premuto sullo schermo la camera si avvicina e si aprono i ricordi; al rilascio si torna
  // il monitor di sinistra (l'anteprima): quello del codice da qui è in parte dietro la testa di Massimo
  const mon = await page.evaluate(() => window.__loft.screenOf(window.__loft.zones.mind.monitors[1]));
  await page.mouse.move(mon[0], mon[1]); await wait(400);
  ok('sopra lo schermo compare il cerchio Click and hold', await page.evaluate(() => getComputedStyle(document.querySelector('.hold')).visibility === 'visible'));
  await page.mouse.down();
  await page.waitForFunction(() => window.__loft.hold.open, null, { timeout: 15000 }).catch(() => {});
  await wait(900);
  ok('tenendo premuto sullo schermo di Massimo si aprono i suoi ricordi', await page.evaluate(() => window.__loft.hold.open && !document.querySelector('.world').hidden));
  await shot('ricordi-massimo');
  await page.mouse.up();
  await page.waitForFunction(() => !window.__loft.hold.open && window.__loft.hold.cam.k < 0.01, null, { timeout: 15000 }).catch(() => {});
  await wait(600);
  ok('al rilascio i ricordi si chiudono e la camera torna', await page.evaluate(() => !window.__loft.hold.open && window.__loft.hold.cam.k < 0.01));
  // clic su Massimo: sopra la testa escono le sue foto vere; un altro clic le rimette via
  await click3D(['mind', 'personPick']);
  await page.waitForFunction(() => window.__loft.pcards.st.open === 'massimo' && !window.__loft.nav.flight, null, { timeout: 20000 }).catch(() => {});
  await wait(1500);
  ok('clic su Massimo: escono le sue foto', await page.evaluate(() => window.__loft.pcards.st.open === 'massimo'));
  await shot('foto-massimo');
  await page.keyboard.press('Escape');
  await wait(800);
  ok('Esc rimette via le foto', await page.evaluate(() => !window.__loft.pcards.isOpen()));
  // Guglielmo: il bottone del pannello (tastiera) sullo storyboard
  await page.click('.js-menu'); await wait(400);
  await page.click('.menu [data-go="strategy"]');
  await arrive('strategy');
  await page.focus('.stop[data-stop="strategy"] .js-mem');
  await page.keyboard.down('Space');
  await page.waitForFunction(() => window.__loft.hold.open, null, { timeout: 15000 }).catch(() => {});
  await wait(700);
  ok('Guglielmo: tenendo premuto (anche da tastiera) si aprono i suoi ricordi', await page.evaluate(() => window.__loft.hold.open && window.__loft.hold.i === 1));
  await shot('ricordi-guglielmo');
  await page.keyboard.up('Space');
  await page.waitForFunction(() => !window.__loft.hold.open, null, { timeout: 15000 }).catch(() => {});
  await wait(1200);

  // il bar: si sceglie un drink, il barista lo prepara sul bancone, poi il modulo
  await page.click('.js-menu'); await wait(400);
  await page.click('.menu [data-go="bar"]');
  await arrive('bar');
  ok('il menu porta al bar', (await active()) === 'bar', await active());
  await shot('bar');
  await page.click('.js-drink >> nth=1');
  await wait(1500);
  const mixing = await page.evaluate(() => ({ busy: window.__loft.bar.state.busy, field: document.querySelector('.js-drink-field').value, checked: document.querySelector('.js-drink[aria-checked="true"]').textContent.trim() }));
  ok('scegliere un drink lo prepara sul bancone e lo mette nel modulo', mixing.busy && mixing.field === 'Spritz' && mixing.checked === 'Spritz', JSON.stringify(mixing));
  ok('il menu ha nove cocktail (Hugo Spritz, Margarita, Espresso Martini, Boulevardier, Jack e Coca, Mojito…) e il barman li prepara con le sue mani', await page.evaluate(() => [...document.querySelectorAll('.js-drink')].map((b) => b.textContent.trim()).join('|') === 'Negroni|Spritz|Gin Tonic|Hugo Spritz|Margarita|Espresso Martini|Boulevardier|Jack e Coca|Mojito' && window.__loft.barman.root.visible && !!(window.__loft.bar.state.hands.R || window.__loft.bar.state.hands.L)));
  await shot('bar-preparazione');
  await page.waitForFunction(() => !window.__loft.bar.state.busy, null, { timeout: 40000 }).catch(() => {});
  await wait(600);
  ok('il drink viene servito', await page.evaluate(() => !window.__loft.bar.state.busy && document.querySelector('.js-order-t').textContent.includes('pronto')));
  await shot('bar-servito');
  // clic sul barman: saluta e chiede cosa servire
  // prima la camera torna dal primo piano sul bicchiere, così il fumetto non copre il barman
  await page.waitForFunction(() => window.__loft.barCam.k < 0.02, null, { timeout: 60000 }).catch(() => {});
  await wait(600);
  const bm = await page.evaluate(() => window.__loft.screenOf(window.__loft.barman.root, 0.45));
  await page.mouse.click(bm[0], bm[1]);
  await wait(1200);
  const hi = await page.evaluate(() => ({ t: document.querySelector('.js-order-t').textContent, greet: window.__loft.barman.st.greet }));
  ok('clic sul barman: “Benvenuto da Two Buttons. Cosa ti preparo?”', hi.t === 'Benvenuto da Two Buttons. Cosa ti preparo?', JSON.stringify(hi));
  // il conto (modulo di contatto) esce solo quando lo si chiede
  ok('il modulo resta nascosto finché non lo si chiede', await page.evaluate(() => !document.querySelector('.js-order').classList.contains('is-open')));
  await page.click('.stop[data-stop="bar"] .js-slip');
  await wait(900);
  ok('“Parliamo del tuo progetto” fa uscire il conto con il drink scelto', await page.evaluate(() => document.querySelector('.js-order').classList.contains('is-open') && document.querySelector('.js-slip-drink').textContent === 'Spritz'));
  await shot('bar-conto');
  await page.click('.js-slip-x');
  await wait(700);
  ok('il modulo del cocktail è un form Netlify con i campi giusti', await page.evaluate(() => { const f = document.querySelector('form[name="cocktail"]'); return !!f && f.hasAttribute('data-netlify') && ['name', 'email', 'project', 'message', 'drink', 'form-name'].every((n) => f.elements[n]); }));
  // la console DJ è nel 3D: un clic porta la camera ai dischi che girano; play, crossfader, manopole, fader e cambio disco
  // si usano sui comandi 3D, senza finestre
  await click3D(['bar', 'djPick']);
  await page.waitForFunction(() => window.__loft.djM.on, null, { timeout: 30000 }).catch(() => {});
  await wait(1200);
  ok('click sulla console: la camera va ai dischi, senza finestre', await page.evaluate(() => window.__loft.djM.on && !document.querySelector('.js-djhud').hidden && !document.getElementById('mixer') && window.__loft.bgm.decks()[0].playing));
  await shot('console-3d');
  const ctrl = (k, f, key) => page.evaluate(([k, f, key]) => { const L = window.__loft; const c = L.zones.bar.djControls.find((o) => o.userData.djc.kind === k && (f == null || o.userData.djc.deck === f) && (key == null || o.userData.djc.key === key || o.userData.djc.track === key)); return L.screenOf(c, 0); }, [k, f, key]);
  const dj = () => page.evaluate(() => { const L = window.__loft, D = L.bgm.desk; return { d: L.bgm.decks(), cross: D.cross, hiA: D.decks[0].hi, rateA: D.decks[0].rate, volA: D.volA, echo: D.fx.echo, anim: L.djM.anim.some(Boolean) }; });
  const drag = async (p, dx, dy) => { await page.mouse.move(p[0], p[1]); await page.mouse.down(); await page.mouse.move(p[0] + dx, p[1] + dy, { steps: 8 }); await page.mouse.up(); };
  let p = await ctrl('play', 1); await page.mouse.click(p[0], p[1]); await wait(700);
  ok('Play sul deck B: parte il secondo disco', (await dj()).d[1].playing);
  await drag(await ctrl('xfade'), 130, 0);
  ok('trascinando il crossfader si mescola dal deck A al deck B', (await dj()).cross > 0.8, String((await dj()).cross));
  await drag(await ctrl('knob', 0, 'hi'), 0, -60);
  ok('la manopola degli alti del deck A, trascinata, alza gli alti del canale A', (await dj()).hiA > 0.3, String((await dj()).hiA));
  await drag(await ctrl('pitch', 0), 0, -30);
  ok('il pitch del deck A cambia il tempo del disco', Math.abs((await dj()).rateA) > 0.1, String((await dj()).rateA));
  await drag(await ctrl('fader', 0), 0, 40);
  ok('il fader del canale A si abbassa', (await dj()).volA < 0.5, String((await dj()).volA));
  p = await ctrl('fx', null, 'echo'); await page.mouse.click(p[0], p[1]); await wait(200);
  ok('il pad ECHO del mixer si aggancia', (await dj()).echo === true);
  const before = (await dj()).d[0].track;
  p = await ctrl('next', 0); await page.mouse.click(p[0], p[1]); await wait(500);
  ok('cambio disco animato: il disco vola dal piatto alla cassetta', (await dj()).anim);
  await wait(3200);
  ok('il tasto successivo cambia il disco del deck A', (await dj()).d[0].track !== before && (await dj()).d[0].playing);
  ok('Massimo lascia la scrivania e va alla console', await page.evaluate(() => window.__loft.ms.st.mode !== 'seat'));
  await wait(1500); await shot('console-mix');
  await page.keyboard.press('Escape'); await wait(2500);
  ok('Esc esce dalla console e torna al bar', await page.evaluate(() => !window.__loft.djM.on && document.querySelector('.js-djhud').hidden));

  // navigazione libera (come CameraControls): trascina, rotella, Walk con WASD, Esc
  await page.evaluate(() => window.__exp.seek(0));
  await wait(1500);
  const rs = () => page.evaluate(() => { const r = window.__loft.rig; return { th: r.goal.theta, r: r.goal.r, t: r.goal.target.toArray(), walk: r.st.walk }; });
  const r0 = await rs();
  await page.mouse.move(1250, 700); await page.mouse.down();
  for (let i = 1; i <= 10; i++) await page.mouse.move(1250 - i * 30, 700 - i * 4);
  await page.mouse.up();
  await wait(800);
  const r1 = await rs();
  ok('trascinare ruota la camera attorno al loft', Math.abs(r1.th - r0.th) > 0.2, `${r0.th.toFixed(2)} → ${r1.th.toFixed(2)}`);
  await page.mouse.move(720, 450);
  for (let i = 0; i < 8; i++) { await page.mouse.wheel(0, -120); await wait(60); }
  await wait(800);
  const r2 = await rs();
  ok('la rotella avvicina la camera', r2.r < r1.r * 0.7, `${r1.r.toFixed(1)} → ${r2.r.toFixed(1)}`);
  await shot('libera-zoom');
  await page.click('.js-walk');
  await wait(1200);
  const w0 = await rs();
  await page.keyboard.down('KeyW'); await wait(1500); await page.keyboard.up('KeyW');
  await wait(600);
  const w1 = await rs();
  const moved = Math.hypot(w1.t[0] - w0.t[0], w1.t[2] - w0.t[2]);
  ok('Walk: si cammina dentro il loft con WASD', w0.walk && w1.t[1] > 1.4 && moved > 0.15, `y ${w1.t[1].toFixed(2)}, passo ${moved.toFixed(2)} m`);
  await shot('walk');
  await page.keyboard.press('Escape');
  await wait(800);
  ok('Esc esce da Walk', !(await rs()).walk);

  // il bagno segreto: la libreria-porta sulla parete di fronte a Massimo (a sinistra del tastierino) chiede il codice;
  // aperta, si entra camminando, ci si guarda attorno trascinando; dentro il rotolo dei crediti e la rivista
  await page.evaluate(() => window.__loft.go(2));
  await arrive('make', 1500);
  const book = await page.evaluate(() => window.__loft.screenOf(window.__loft.bath.bookPick, 0));
  await page.mouse.click(book[0], book[1]);
  await page.waitForFunction(() => window.__loft.codeM.on, null, { timeout: 30000 }).catch(() => {});
  ok('clic sulla libreria-porta: si apre il tastierino a codice (la porta resta chiusa)', await page.evaluate(() => window.__loft.codeM.on && !document.querySelector('.js-codehud').hidden && !window.__loft.bath.st.open && !window.__loft.bath.st.unlocked));
  await shot('codice');
  for (const k of '1234') await page.keyboard.press(k);
  await wait(900);
  ok('codice sbagliato: respinto, il tastierino si svuota e la porta resta chiusa', await page.evaluate(() => window.__loft.codeM.on && window.__loft.codeM.v === '' && !window.__loft.bath.st.unlocked && Math.abs(window.__loft.bath.door.rotation.y) < 0.05));
  for (const k of '2222') await page.keyboard.press(k);
  // in headless i tween rallentano: li si porta a fine corsa finché non si è dentro
  for (let i = 0; i < 40; i++) {
    if (await page.evaluate(() => window.__loft.bathM.ready && window.__loft.bath.st.doorK > 0.96)) break;
    await wait(1000);
    await page.evaluate(() => { const L = window.__loft; if (L.nav.flight) L.nav.flight.tween.progress(1); else L.bathLook.tl?.progress(1); });
  }
  await wait(800);
  const bath = await page.evaluate(() => { const L = window.__loft; return { on: L.bathM.on, ready: L.bathM.ready, cls: document.documentElement.classList.contains('is-bath'), hud: !document.querySelector('.js-bathhud').hidden, door: L.bath.st.doorK, occ: L.bath.st.occ, z: L.bathLook.pos.z }; });
  ok('codice 2222: la porta si apre e si entra camminando nel bagno segreto', bath.on && bath.ready && bath.cls && bath.hud && bath.door > 0.96 && bath.z < -2.5, JSON.stringify(bath));
  ok('dentro: l\'insegna è OCCUPATO e il bagno risulta occupato da noi', bath.occ === 'user');
  const yaw0 = await page.evaluate(() => window.__loft.bathLook.yaw);
  await page.mouse.move(400, 300); await page.mouse.down(); await page.mouse.move(520, 310, { steps: 6 }); await page.mouse.up();
  await wait(400);
  ok('si guarda attorno trascinando', Math.abs((await page.evaluate(() => window.__loft.bathLook.yaw)) - yaw0) > 0.1);
  await shot('bagno');
  await page.evaluate(() => { const L = window.__loft; L.bath.poke('duck', L.gsap, { t: L.bathM.t }); L.bath.poke('wc', L.gsap, { t: L.bathM.t }); });
  await wait(1500);
  await page.evaluate(() => window.__loft.bathRoll());
  await wait(3500);
  await page.evaluate(() => { const L = window.__loft; L.gsap.globalTimeline.getChildren().forEach((t) => t.progress?.(1)); });
  await wait(1200);
  ok('il rotolo si srotola sul pavimento', await page.evaluate(() => window.__loft.bath.rollSt.out && window.__loft.bath.rollSt.p > 0.9));
  await shot('bagno-crediti');
  await page.evaluate(() => window.__loft.bathRoll());
  await wait(800);
  await page.evaluate(() => window.__loft.bathMag());
  await wait(3500);
  await page.evaluate(() => { const L = window.__loft; L.gsap.globalTimeline.getChildren().forEach((t) => t.progress?.(1)); });
  await wait(1200);
  ok('ci si avvicina alla rivista appesa al muro', await page.evaluate(() => window.__loft.bath.magSt.on && window.__loft.bath.magSt.i === -1));
  await page.evaluate(() => window.__loft.bathMag()); // un tocco: si gira la prima pagina, verso l'alto come un calendario
  await wait(2500);
  await page.evaluate(() => { const L = window.__loft; L.gsap.globalTimeline.getChildren().forEach((t) => t.progress?.(1)); });
  await wait(1200);
  ok('la rivista si sfoglia: primo progetto del portfolio', await page.evaluate(() => window.__loft.bath.magSt.on && window.__loft.bath.magSt.i === 0 && !window.__loft.bath.magSt.busy));
  await shot('bagno-rivista');
  await page.keyboard.press('Escape'); // il primo Esc ripone la rivista
  await wait(2500);
  ok('Esc ripone la rivista senza uscire dal bagno', await page.evaluate(() => !window.__loft.bath.magSt.on && window.__loft.bathM.on));
  await page.keyboard.press('Escape');
  for (let i = 0; i < 25; i++) {
    if (await page.evaluate(() => !window.__loft.bathM.on && !window.__loft.bath.st.busy && window.__loft.bathCam.k < 0.01)) break;
    await wait(1000);
    await page.evaluate(() => { const L = window.__loft; L.bathLook.tl?.progress(1); });
  }
  ok('Esc esce dal bagno: la porta si richiude e torna libero', await page.evaluate(() => { const L = window.__loft; return !L.bathM.on && !document.documentElement.classList.contains('is-bath') && Math.abs(L.bath.door.rotation.y) < 0.05 && !L.bath.st.occ; }));
  // Massimo e Guglielmo: il tasto sulla scrivania lo manda in bagno; se è occupato, chi arriva dopo bussa e aspetta
  const trip = await page.evaluate(() => {
    const L = window.__loft, ev = [];
    L.gsap.ticker.lagSmoothing(0);
    L.wcCall('massimo');
    const sim = (n, dt = 0.05) => { for (let i = 0; i < n; i++) {
      L.wcTick(dt);
      L.ms.update(dt, L.wcTrip.massimo.want ? 'wc' : 'desk', { wc: L.wcTrip.massimo.g }, 0);
      L.gu.update(dt, L.wcTrip.guglielmo.want ? 'wc' : 'seat', false, 0, false, L.wcTrip.guglielmo.g);
      L.bath.update(0, dt, null, null);
    } };
    let inside = false; let sawOcc = false; let gWaited = false; let gDone = false;
    for (let k = 0; k < 4000; k++) {
      sim(1);
      if (k === 100) L.wcCall('guglielmo');
      if (L.ms.st.mode === 'in') { inside = true; sawOcc = L.bath.st.occ === 'massimo'; }
      if (L.gu.st.mode === 'wait') gWaited = true;
      if (L.gu.st.mode === 'in') gDone = true;
      if (k > 200 && L.ms.seated() && L.gu.seated() && !L.wcTrip.claim && !L.wcTrip.massimo.want && !L.wcTrip.guglielmo.want) break;
    }
    return { inside, sawOcc, gWaited, gDone, mSeat: L.ms.seated(), gSeat: L.gu.seated(), claim: L.wcTrip.claim };
  });
  ok('Massimo va in bagno (insegna OCCUPATO), Guglielmo lo trova occupato e aspetta, poi ci va e tornano entrambi a sedersi', trip.inside && trip.sawOcc && trip.gWaited && trip.gDone && trip.mSeat && trip.gSeat && !trip.claim, JSON.stringify(trip));
  // tasti numerici verso il bagno e la console: 8 apre la console, 9 ne esce al bar, 2 apre il bagno (il codice è già stato trovato), 3 ne esce
  await page.keyboard.press('8');
  await page.waitForFunction(() => window.__loft.djM.on, null, { timeout: 30000 }).catch(() => {});
  ok('il tasto 8 apre la console', await page.evaluate(() => window.__loft.djM.on && document.querySelector('.js-label').textContent.startsWith('08 / 09')));
  await page.keyboard.press('9');
  await arrive('bar');
  ok('dalla console il tasto 9 porta al bar', (await active()) === 'bar' && !(await page.evaluate(() => window.__loft.djM.on)), await active());
  await page.keyboard.press('2');
  await page.waitForFunction(() => window.__loft.bathM.on || window.__loft.codeM.on, null, { timeout: 30000 }).catch(() => {});
  ok('il tasto 2 porta al bagno', await page.evaluate(() => window.__loft.bathM.on || window.__loft.codeM.on));
  await wait(1500);
  await page.keyboard.press('3');
  await page.waitForFunction(() => !window.__loft.bathM.on && !window.__loft.codeM.on, null, { timeout: 30000 }).catch(() => {});
  await arrive('make', 1500);
  ok('dal bagno il tasto 3 riporta a Cosa facciamo', (await active()) === 'make' && !(await page.evaluate(() => window.__loft.bathM.on)), await active());
  ok('il menu elenca le 9 aree numerate, con bagno e console', await page.evaluate(() => [...document.querySelectorAll('.menu [data-go] b')].map((b) => b.textContent).join('') === '0123456789' && !!document.querySelector('.menu [data-go="bath"]') && !!document.querySelector('.menu [data-go="dj"]')));
  // lingua: italiano di base, inglese con ?lang=en
  ok('il sito è in italiano', await page.evaluate(() => document.documentElement.lang === 'it' && document.querySelector('.js-menu').textContent.trim() === 'Aree'));
  const u = new URL(page.url()); u.searchParams.set('lang', 'en');
  await page.goto(u.toString());
  await page.waitForFunction(() => window.__loft && document.documentElement.classList.contains('is-ready'), null, { timeout: 120000 }).catch(() => {});
  const en = await page.evaluate(() => ({ lang: document.documentElement.lang, menu: document.querySelector('.js-menu').textContent.trim(), title: document.title, link: document.querySelector('.bar__lang')?.textContent }));
  ok('versione inglese con ?lang=en', en.lang === 'en' && en.menu === 'Areas' && en.title.includes('The Loft') && en.link === 'IT', JSON.stringify(en));
  await shot('inglese');
  u.searchParams.set('lang', 'it');
  await page.goto(u.toString());
  await page.waitForFunction(() => window.__loft && document.documentElement.classList.contains('is-ready'), null, { timeout: 120000 }).catch(() => {});
}
