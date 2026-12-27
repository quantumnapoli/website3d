// Typography system: testo tipografico dentro la scena 3D (piani con texture ad alta risoluzione,
// occludibili dagli oggetti) e utilità per il testo HTML semantico che resta accessibile.
import * as THREE from 'three';
import { isMobile } from '../core.js';

/** Attende che il font sia pronto prima di disegnarlo su canvas (altrimenti si usa il fallback). */
export async function fontsReady(specs = []) {
  if (!document.fonts) return;
  await Promise.allSettled(specs.map((s) => document.fonts.load(s)));
  await document.fonts.ready;
}

/**
 * Disegna righe di testo su canvas e restituisce { texture, aspect, canvas }.
 * lines: string | string[]; font: es. '800 200px "Big Shoulders Display"'.
 */
export function typeTexture(lines, {
  font = '700 180px sans-serif', color = '#ffffff', background = null, align = 'center',
  lineHeight = 1.0, letterSpacing = 0, padding = 0.08, maxWidth = isMobile ? 1536 : 2048, stroke = null, strokeWidth = 0,
  mode = 'fill', bump = false,
} = {}) {
  lines = Array.isArray(lines) ? lines : [lines];
  const cv = document.createElement('canvas');
  const ctx = cv.getContext('2d');
  ctx.font = font;
  if ('letterSpacing' in ctx) ctx.letterSpacing = `${letterSpacing}px`;
  const size = parseFloat(font.match(/(\d+(?:\.\d+)?)px/)?.[1] || 100);
  const widths = lines.map((l) => ctx.measureText(l).width);
  const tw = Math.max(...widths);
  const lh = size * lineHeight;
  const pad = size * padding;
  let W = Math.ceil(tw + pad * 2), H = Math.ceil(lh * lines.length + pad * 2);
  const scale = Math.min(1, maxWidth / W);
  cv.width = Math.ceil(W * scale); cv.height = Math.ceil(H * scale);
  ctx.scale(scale, scale);
  ctx.font = font;
  if ('letterSpacing' in ctx) ctx.letterSpacing = `${letterSpacing}px`;
  if (background) { ctx.fillStyle = background; ctx.fillRect(0, 0, W, H); }
  ctx.textBaseline = 'middle';
  ctx.textAlign = align;
  const x = align === 'center' ? W / 2 : align === 'right' ? W - pad : pad;
  lines.forEach((l, i) => {
    const y = pad + lh * (i + 0.5);
    if (mode !== 'stroke') { ctx.fillStyle = color; ctx.fillText(l, x, y); }
    if (stroke || mode === 'stroke') { ctx.strokeStyle = stroke || color; ctx.lineWidth = strokeWidth || size * 0.02; ctx.strokeText(l, x, y); }
  });
  const texture = new THREE.CanvasTexture(cv);
  texture.colorSpace = bump ? THREE.NoColorSpace : THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  texture.generateMipmaps = true;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  return { texture, aspect: W / H, canvas: cv };
}

/** Piano tipografico largo `width` unità, con materiale non illuminato o illuminato (lit: true). */
export function typePlane(lines, width, opts = {}) {
  const { lit = false, opacity = 1, depthWrite = false, side = THREE.FrontSide, toneMapped = false, ...texOpts } = opts;
  const { texture, aspect } = typeTexture(lines, texOpts);
  const geo = new THREE.PlaneGeometry(width, width / aspect);
  const mat = lit
    ? new THREE.MeshStandardMaterial({ map: texture, transparent: true, roughness: 0.7, alphaTest: 0.02, side, opacity })
    : new THREE.MeshBasicMaterial({ map: texture, transparent: true, depthWrite, side, opacity, toneMapped });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.userData.aspect = aspect;
  return mesh;
}
