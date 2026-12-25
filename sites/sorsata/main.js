// Sorsata: la borraccia cade da una sezione all'altra e cambia colore sulla linea di confine; si apre, si smonta, si incide.
import { THREE, fermo, lim, mix, fra, liscia, $, $$, avvia } from './_shared/engine/prodotto/scena.js';
import { creaBorraccia, incisione } from './prodotto.js';
const C = (h) => new THREE.Color(h), html = document.documentElement;
/* colore della borraccia per sezione: quello della pagina che sta per arrivare */
const COL = ['#2a63f0', '#12906c', '#97306f', '#f0f0ec', '#f04a22'];
avvia({ fov: 24, alfa: true, ombra: 2.6, luci: [[-7, 1, 3, 1.6, 9, 9], [7, 0.5, 2.5, 0.9, 9, 7], [0, 7, 2, 8, 3, 6], [0, -7, 2, 10, 5, 1], [2.6, 3, 8, 2.2, 5, 1.6], [0, 1, -8, 12, 5, 1.6]], crea: async (S, avanza) => {
  const { scene, cam, tel } = S, F = (o) => new THREE.MeshPhysicalMaterial(o), inc = incisione();
  const u = { yL: { value: -1e5 }, c1: { value: C(COL[0]) }, c2: { value: C(COL[1]) }, sp: { value: 0 }, inc: { value: inc.t }, ki: { value: 0 } };
  /* due colori divisi dalla linea di schermo + spicchio aperto */
  const doppio = (m, { taglia = false, scritta = false, tinta = true } = {}) => { m.customProgramCacheKey = () => 'd' + taglia + scritta + tinta; m.onBeforeCompile = (s) => { Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vO;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvO=position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vO;uniform float yL,sp,ki;uniform vec3 c1,c2;uniform sampler2D inc;')
      .replace('#include <color_fragment>', `#include <color_fragment>\n${taglia ? 'if(sp>.001&&abs(atan(vO.x,vO.z))<sp)discard;' : ''}${tinta ? 'diffuseColor.rgb*=mix(c2,c1,step(yL,gl_FragCoord.y));' : ''}float sc=0.;${scritta ? 'vec2 q=vec2(atan(vO.x,vO.z)*.53/1.86+.5,(vO.y+.42)/1.86+.5);if(all(greaterThan(q,vec2(0.)))&&all(lessThan(q,vec2(1.))))sc=texture2D(inc,q).r*ki;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.8,.82,.85),sc);' : ''}`)
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor=mix(metalnessFactor,1.,sc);roughnessFactor=mix(roughnessFactor,.28,sc);').replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>'); }; return m; };
  const M = { corpo: doppio(F({ color: '#fff', roughness: 0.36, clearcoat: 0.35, clearcoatRoughness: 0.35 }), { taglia: true, scritta: true }), tappo: doppio(F({ color: '#d6d6d6', roughness: 0.42 })), gomma: doppio(F({ color: '#b0b0b0', roughness: 0.62 })), acciaio: F({ color: '#e3e6ea', metalness: 1, roughness: 0.2 }), acciaioT: doppio(F({ color: '#d5d9de', metalness: 1, roughness: 0.27 }), { taglia: true, tinta: false }), taglio: F({ color: '#f6f8fa', metalness: 0.4, roughness: 0.35, side: THREE.DoubleSide }), bianco: F({ color: '#f4f4f0', roughness: 0.3, clearcoat: 0.6 }), acqua: F({ color: '#8fd4ff', roughness: 0.04, transparent: true, opacity: 0.42, clearcoat: 1, clearcoatRoughness: 0, depthWrite: false }), ghiaccio: F({ color: '#ffffff', roughness: 0.12, transparent: true, opacity: 0.62, clearcoat: 1, clearcoatRoughness: 0.05 }) };
  const b = creaBorraccia(M, tel); await avanza(0.7); const perno = new THREE.Group(); perno.add(b.g); scene.add(perno); S.studio('#8d9096'); scene.environmentIntensity = 0.95; S.sole.position.set(-3.4, 5, 6); S.sole.intensity = 1.5;
  try { await document.fonts.load('600 100px Lexend'); } catch {} const campo = $('#scritta'); let attuale = 'Sorsata'; inc.scrivi(attuale); campo.addEventListener('input', () => { attuale = campo.value.trim() || 'Sorsata'; inc.scrivi(attuale); });
  const sez = $$('.p'), sotto = sez.map((x) => $$('.dentro > p, .incidi, form', x)), CC = COL.map(C), meta = $('meta[name=theme-color]'), fondi = ['#e2371c', '#1b4fd6', '#0b6a50', '#6b1d52', '#17181d']; let ult = -1;
  /* posa di riposo di ogni sezione */
  const RIP = [{ rz: 0.3, rx: 0.12, ry: 0.2 }, { rz: -0.14, rx: 0.14, ry: 0 }, { rz: 0.16, rx: 0.34, ry: 0.5 }, { rz: -0.12, rx: 0.06, ry: 0 }, { rz: 0.22, rx: 0.12, ry: 0.4 }];
  return (t, tt, dt, pt) => {
    const v = S.stretto(), i = Math.min(4, Math.floor(t)), p = i === 4 ? 0 : t - i, c = lim((p - 0.5) / 0.5), n = Math.min(4, i + 1), A = RIP[i], B = RIP[n];
    /* linea di confine: il bordo vero tra le sezioni, in pixel del canvas */
    const y = i < 4 ? sez[n].getBoundingClientRect().top : S.H * 9, yt = S.forza == null ? y : S.H * (1 - c), px = S.r.getPixelRatio(); u.yL.value = i < 4 && c > 0 ? (S.H - yt) * px : -1e5; u.c1.value.copy(CC[i]); u.c2.value.copy(CC[n]); const q = c > 0.5 ? n : i; if (q !== ult) { ult = q; meta.content = fondi[q]; html.style.setProperty('--fondo', fondi[q]); }
    cam.position.set(0, 0, 10); cam.lookAt(0, 0, 0); cam.updateProjectionMatrix(); const [w, h] = S.larg(10), s = v ? 0.72 : 1.06, os = fermo ? 0 : Math.sin(tt * 0.9) * 0.03;
    /* caduta: si stacca, sale appena, precipita con una giravolta e rimbalza */
    const su = Math.sin(lim(c / 0.3) * Math.PI) * 0.16, cade = c < 0.3 ? 0 : (c - 0.3) / 0.7, g = cade < 0.72 ? (cade / 0.72) ** 2 : 1, rim = cade > 0.72 ? Math.abs(Math.sin((cade - 0.72) / 0.28 * Math.PI * 2)) * 0.1 * (1 - (cade - 0.72) / 0.28) : 0, arco = g < 0.5 ? -g * 2 * (h + 2.0) : (1 - g) * 2 * (h + 2.0), giro = liscia(c), dir = i % 2 ? -1 : 1;
    const e = i === 2 ? fra(p, 0.02, 0.3) * (1 - fra(p, 0.42, 0.56)) : 0, sp = i === 1 ? fra(p, 0.02, 0.26) * (1 - fra(p, 0.42, 0.55)) : 0;
    perno.scale.setScalar(s * (1 - (v ? 0.2 : 0.36) * e)); perno.position.set(v ? 0.0 : Math.sin(giro * Math.PI) * 0.5 * dir, su + (c > 0 ? arco * 1 : 0) * (g > 0 && g < 1 ? 1 : 0) + rim + os - (v ? 0.0 : 0) - 0.02, 0);
    perno.rotation.set(mix(A.rx, B.rx, giro) + pt.sy * -0.1, 0, mix(A.rz, B.rz, giro) + dir * giro * Math.PI * 2); b.g.rotation.y = mix(A.ry, B.ry, giro) + pt.rot + pt.sx * 0.25 + os * 2; b.g.position.y = -0.12;
    sotto.forEach((l, j) => l.forEach((x) => { x.style.opacity = j === i ? 1 - lim(c * 2.6) : j === n ? lim((c - 0.55) * 3) : 0; }));
    /* spicchio */
    u.sp.value = sp * 0.95; b.facce.forEach((f) => { f.visible = sp > 0.005; f.rotation.y = -Math.PI / 2 + f.userData.d * u.sp.value; }); b.liquido.visible = sp > 0.005;
    /* pezzi */
    for (const [n2, d] of [['tappo', 1.15], ['beccuccio', 0.62], ['anello', 0.3], ['fondo', -0.62]]) b.Z[n2].position.y = d * e; b.Z.corpo.position.y = -0.12 * e; b.Z.tappo.rotation.y = e * 3.2; b.Z.beccuccio.rotation.y = -e * 1.4;
    u.ki.value = i === 3 ? 1 : (i === 2 ? fra(p, 0.9, 1) : 1);
    S.r.render(scene, cam);
  };
} });
