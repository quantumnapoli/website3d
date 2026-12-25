// Lastra: la lama di luce attraversa il telefono e ne lascia il disegno, poi si entra dall'obiettivo fino al processore.
import { THREE, gsap, fermo, lim, mix, fra, liscia, $, avvia, pose, tinte, RUMORE } from './_shared/engine/prodotto/scena.js';
import { creaTelefono, creaTunnel, OCCHIO, D } from './prodotto.js';
const C = (h) => new THREE.Color(h), html = document.documentElement;
const TINTE = [['Cobalto', '#1c3fdb', '#2a50f5'], ['Arancio', '#d9480b', '#f25a14'], ['Verde pino', '#0c5b49', '#107360'], ['Inchiostro', '#1d2026', '#2d3139']];

avvia({ fov: 26, ombra: 3, luci: [[0, 7, 2, 7, 2.2, 9], [-7, 1, 3, 1.3, 9, 9], [7, -1, 2, 0.8, 9, 6], [0, -7, 2, 10, 5, 0.9, 1], [3, 4, 8, 3.5, 1.6, 2.2], [0, 2, -8, 9, 3, 5], [-5, -3, -6, 1.5, 6, 5], [6.1, 3.4, 2.6, 0.9, 9, 4.5], [4.9, 4.6, 3.4, 0.25, 9, 3]], crea: async (S, avanza) => {
  const { scene, cam, U, tel } = S, F = (o) => new THREE.MeshPhysicalMaterial(o), luce = C('#6fe0ff'); U.uMs.value = 0; U.uG.value.copy(luce);
  const lineeM = (tun) => new THREE.ShaderMaterial({ uniforms: { uL: tun ? { value: 9 } : U.uL, c: { value: luce }, k: { value: 1 }, t: { value: 0 }, zc: { value: 0 }, cal: { value: C('#ff9a3d') } }, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending,
    vertexShader: 'attribute float f;varying float y,g,z,d;void main(){y=position.y;z=position.z;g=f;vec4 p=modelViewMatrix*vec4(position,1.);d=-p.z;gl_Position=projectionMatrix*p;}',
    fragmentShader: tun ? 'varying float g,z,d;uniform float k,t;uniform vec3 c,cal;void main(){float i=pow(max(0.,sin(z*1.3+t*5.+g*40.)),24.);float n=smoothstep(.02,.5,d)*exp(-d*.16);vec3 h=mix(c,cal,smoothstep(-9.,-15.,z));gl_FragColor=vec4(h*(g*.8+i*1.6)*n*k,1.);}' : 'varying float y,g;uniform float uL,k;uniform vec3 c;void main(){float d=uL-y;if(d<0.)discard;gl_FragColor=vec4(c*(g*.55+exp(-d*9.)*1.2)*k,1.);}' });
  const M = {
    telaio: S.taglia(F({ color: TINTE[0][2], metalness: 0.85, roughness: 0.3, clearcoat: 0.3, clearcoatRoughness: 0.3 })), retro: S.taglia(F({ color: TINTE[0][2], roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.03 })), isola: S.taglia(F({ color: TINTE[0][2], roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.02 })), cornice: S.taglia(F({ color: '#dfe3ea', metalness: 1, roughness: 0.2, envMap: S.neutro })),
    buio: S.taglia(F({ color: '#08090c', roughness: 0.35, clearcoat: 0.5 })), lente: S.taglia(F({ color: '#0a0d18', roughness: 0.04, clearcoat: 1, clearcoatRoughness: 0, iridescence: 1, iridescenceIOR: 1.7, iridescenceThicknessRange: [180, 420], envMap: S.neutro, envMapIntensity: 1.6 })),
    vetro: S.taglia(F({ color: '#0b0e18', roughness: 0.02, transparent: true, opacity: 0.24, clearcoat: 1, clearcoatRoughness: 0 })), fuga: S.taglia(F({ color: TINTE[0][1], roughness: 0.5 })), flash: S.taglia(F({ color: '#fff6e0', roughness: 0.25, emissive: '#fff2cc', emissiveIntensity: 0.35 })), cornicione: S.taglia(F({ color: '#060709', roughness: 0.15, clearcoat: 1 })),
    nulla: new THREE.MeshBasicMaterial(), spettro: S.spettro, linee: lineeM(false), tunnel: lineeM(true), quadro: new THREE.MeshBasicMaterial({ color: '#0b2a38' }), oro: F({ color: '#f1b65c', metalness: 1, roughness: 0.28, envMap: S.neutro }), chip: F({ color: '#14161b', roughness: 0.32, clearcoat: 0.8, clearcoatRoughness: 0.2, envMap: S.neutro }),
    cuore: new THREE.ShaderMaterial({ uniforms: { t: { value: 0 }, k: { value: 0 } }, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, vertexShader: 'varying vec2 u;void main(){u=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 u;uniform float t,k;void main(){float d=max(abs(u.x),abs(u.y));vec2 q=abs(fract(u*8.)-.5);float g=smoothstep(.47,.5,max(q.x,q.y));vec2 i=floor(u*8.);float n=fract(sin(dot(i,vec2(12.9,78.2)))*43758.5);float b=.5+.5*sin(t*3.+n*30.);float o=smoothstep(.02,.0,abs(d-.42));vec3 c=vec3(1.,.5,.14);gl_FragColor=vec4(c*(g*.35+b*b*b*.9*step(.45,n)*(1.-g)+o*1.4)*smoothstep(.48,.42,d)*k,1.);}' }),
    vetroS: F({ color: '#000', roughness: 0.03, clearcoat: 1, clearcoatRoughness: 0, transparent: true, opacity: 0.1, blending: THREE.AdditiveBlending }),
    schermo: new THREE.ShaderMaterial({ uniforms: { t: { value: 0 }, a: { value: C(TINTE[0][2]) }, p: { value: new THREE.Vector3(0.5, 0.5, 0) }, ora: { value: null }, k: { value: 1 } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec2 u;uniform float t,k;uniform vec3 a,p;uniform sampler2D ora;${RUMORE}void main(){vec2 q=vec2(u.x,u.y*2.1);vec2 d=q-vec2(p.x,p.y*2.1);float r=length(d);q+=normalize(d+1e-4)*sin(r*22.-t*7.)*exp(-r*4.)*.09*p.z;float n=fb(vec3(q*1.15,t*.07)),m=fb(vec3(q*1.4+n*2.4,t*.1+4.));float b=sin((m*2.6+q.y*.55-q.x*.4)*6.2831);vec3 lu=mix(a,vec3(1.),.62),sc=a*.1;vec3 c=mix(sc,a*1.05,smoothstep(-.9,.5,b));c=mix(c,lu,pow(smoothstep(.1,1.,b),3.));c=mix(c,vec3(1.,.93,.84),pow(smoothstep(.72,1.,b),4.)*.8);c=mix(c,a*.1,smoothstep(.6,.86,u.y)*.93);vec4 o=texture2D(ora,u);c=mix(c,vec3(1.),o.a);float is=length((u-vec2(.5,.965))*vec2(1.,2.1));c*=smoothstep(.022,.025,is);gl_FragColor=vec4(c*k,1.);\n#include <colorspace_fragment>\n}` }),
  };
  await avanza(0.35); const T = creaTelefono(M, tel); await avanza(0.7); const tu = creaTunnel(M, tel); await avanza(0.85);
  const perno = new THREE.Group(); perno.add(T.g); scene.add(perno); tu.g.position.set(OCCHIO[0] - 0.09, OCCHIO[1] + 0.14, D / 2); T.g.add(tu.g);
  const calore = new THREE.PointLight('#ff8a30', 0, 9, 1.6); calore.position.set(0, 0, -14.2); tu.g.add(calore);
  /* l'ora vera del visitatore sullo schermo */
  const tc = document.createElement('canvas'); tc.width = 512; tc.height = 1075; const tx = new THREE.CanvasTexture(tc); M.schermo.uniforms.ora.value = tx; const ora = () => { const x = tc.getContext('2d'), d = new Date(); x.clearRect(0, 0, 512, 1075); x.fillStyle = '#fff'; x.textAlign = 'center'; x.font = '500 150px Geist, sans-serif'; x.fillText(d.toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' }), 256, 262); x.font = '500 30px Geist, sans-serif'; x.fillText(d.toLocaleDateString('it-IT', { weekday: 'long', day: 'numeric', month: 'long' }), 256, 118); tx.needsUpdate = true; }; try { await document.fonts.load('500 40px Geist'); } catch {} ora(); setInterval(ora, 20000);

  let K = []; const fai = () => { const v = S.stretto(); K = [
    [0, { x: 0, y: v ? 0.12 : 0.02, d: v ? 11.4 : 8.4, rx: -0.28, ry: 0.5, rz: v ? 0.32 : 0.62 }],
    [0.95, { x: v ? 0 : 0.06, y: v ? 0.1 : 0.05, d: v ? 14 : 8.6, rx: -0.5, ry: 0.55, rz: v ? 0.5 : 1.2 }],
    [1.5, { x: v ? 0 : 0.06, y: v ? 0.1 : 0.05, d: v ? 13.4 : 8, rx: -0.62, ry: 0.2, rz: v ? 0.62 : 1.32 }],
    [1.98, { x: 0, y: v ? 0.08 : 0, d: v ? 11 : 8, rx: -0.3, ry: -0.5, rz: v ? 0.3 : 0.5 }],
    [2.25, { x: 0, y: 0, d: 7, rx: 0, ry: 0, rz: 0 }], [3, { x: 0, y: 0, d: 7, rx: 0, ry: 0, rz: 0 }]]; }; fai(); addEventListener('resize', fai);
  const cf = C(TINTE[0][1]), nero = C('#03060b'), ray = new THREE.Raycaster(), v2 = new THREE.Vector2(); let tin = 0;
  tinte($('#tinte'), TINTE.map((t) => [t[0], t[2]]), (i, sub) => { tin = i; const [n, f, g] = TINTE[i]; $('#nomecolore').textContent = n; html.style.setProperty('--fondo', f); $('meta[name=theme-color]').content = f; const A = cf.clone(), B = C(f), G = M.retro.color.clone(), H = C(g), o = { k: 0 }, met = () => { cf.lerpColors(A, B, o.k); for (const m of ['telaio', 'retro', 'isola']) M[m].color.lerpColors(G, H, o.k); M.fuga.color.copy(cf); M.schermo.uniforms.a.value.copy(M.retro.color); }; S.studio(f); if (sub || fermo) { o.k = 1; met(); } else gsap.to(o, { k: 1, duration: 0.8, ease: 'power2.inOut', onUpdate: met }); });

  return (t, tt, dt, pt) => {
    const v = S.stretto(), k = pose(K, Math.min(t, 3)), bu = fra(t, 0.4, 0.92) * (t < 3 ? 1 : 0), Z = lim((t - 2.02) / 0.86), col = t >= 3;
    scene.background.copy(cf).lerp(nero, bu); scene.environmentIntensity = mix(1, 0.5, bu); S.sole.intensity = mix(1.6, 0.6, bu);
    U.uL.value = col ? -9 : mix(-1.75, 1.75, lim((t - 1.04) / 0.62)); U.uGf.value = col ? 0 : fra(t, 0.99, 1.06) * (1 - fra(t, 1.66, 1.74)); S.spettro.uniforms.k.value = col ? 0 : 0.55 * (1 - fra(Z, 0.05, 0.25)); M.linee.uniforms.k.value = col ? 0 : 1 - fra(Z, 0.12, 0.3);
    const fuori = t > 1.72 && !col; for (const m of T.pezzi) m.visible = !fuori; T.schermo.visible = T.vetro.visible = t < 0.9 || col; T.dis.visible = T.ombre.visible = t > 0.95 && t < 2.5;
    cam.fov = 26; cam.position.set(0, 0, 10); cam.rotation.set(0, 0, 0); cam.near = 0.1; cam.clearViewOffset(); tu.g.visible = Z > 0 && !col; calore.intensity = 0;
    const [w, h] = S.larg(10), osc = fermo ? 0 : Math.sin(tt * 0.7) * 0.04;
    if (!col) {
      const s = 10 / k.d, dr = pt.rot * (1 - fra(t, 0.3, 0.7)), al = 1 - fra(t, 1.98, 2.2); perno.scale.setScalar(s); perno.position.set(k.x * w, k.y * h + osc * al, 0); perno.rotation.set(k.rx + (osc * 0.6 - pt.sy * 0.1) * al, k.ry + dr + pt.sx * 0.16 * al, k.rz);
      if (Z > 0) { /* dentro l'obiettivo */
        M.tunnel.uniforms.t.value = tt; M.tunnel.uniforms.k.value = fra(Z, 0.02, 0.22); M.cuore.uniforms.t.value = tt; M.cuore.uniforms.k.value = fra(Z, 0.55, 0.9); calore.intensity = 26 * fra(Z, 0.5, 1); M.quadro.color.set('#0b2a38').lerp(C('#3a1c08'), fra(Z, 0.5, 1));
        const ox = tu.g.position.x * s, oy = tu.g.position.y * s, avv = Z < 0.3 ? mix(10, 0.4 * s, liscia(Z / 0.3)) : mix(0.4 * s, -(tu.F - 2.6) * s, 1 - Math.pow(1 - (Z - 0.3) / 0.7, 1.7)), c = fra(Z, 0, 0.26); cam.position.set(ox * c, oy * c, avv); cam.near = 0.02; cam.fov = mix(26, v ? 86 : 70, fra(Z, 0.12, 0.5)); cam.rotation.z = Math.sin(Z * 5) * 0.12 * (1 - fra(Z, 0.8, 1)); cam.rotation.y = -pt.sx * 0.08 * c; cam.rotation.x = pt.sy * 0.06 * c;
        const di = fra(Z, 0.8, 1); if (di) cam.setViewOffset(S.W, S.H, v ? 0 : -0.16 * S.W * di, v ? 0.08 * S.H * di : 0, S.W, S.H); scene.environmentIntensity = mix(0.5, 0.25, Z);
      }
    } else { /* davanti: schermo acceso, si gira e si tocca */
      const c = t - 3, d = v ? 11.6 : 7.7, s = 10 / d, e = fra(c, 0.0, 0.55), fi = fra(t, 3.75, 4); perno.scale.setScalar(s); perno.position.set((v ? 0 : mix(0.0, -0.1, fi)) * w, (v ? 0.14 + 0.05 * fi : 0) * h + osc, 0); perno.rotation.set(-0.12 - pt.sy * 0.12 + (1 - e) * -0.5, Math.PI + mix(1.5, -0.32, e) + pt.rot + pt.sx * 0.2 + fi * 0.25, v ? 0.08 : mix(-0.5, 0.12, e));
      const u = M.schermo.uniforms; u.t.value = tt; u.p.value.z *= Math.exp(-dt * 0.9); if (pt.vivo && performance.now() - pt.t < 120) { v2.set(pt.nx, pt.ny); ray.setFromCamera(v2, cam); const q = ray.intersectObject(T.schermo)[0]; if (q) { u.p.value.set(q.uv.x, q.uv.y, Math.min(1, u.p.value.z + 0.12)); } }
    }
    if (t < 1) M.schermo.uniforms.t.value = tt;
    cam.updateProjectionMatrix(); const V = $('#vela'), a = fra(t, 2.9, 2.985), b = fra(t, 3.0, 3.14); V.style.background = TINTE[tin][1]; V.style.opacity = 1 - b; V.style.clipPath = `circle(${t > 2.9 && t < 3.15 ? a * 130 : 0}% at ${v ? '50% 42%' : '66% 50%'})`;
    S.r.render(scene, cam);
  };
} });
