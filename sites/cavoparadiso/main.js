// Template: hero video scrubbato + oggetto 3D che cambia stato per capitolo.
// Ogni sito sostituisce buildScene() con la propria regia.
import {
  THREE, gsap, ScrollTrigger, createStage, smoothScroll, autoReveal, boot,
  scrubVideo, mediaReady, webglAvailable, noWebGLFallback, customCursor, particles, isMobile,
} from './_shared/engine/core.js';

smoothScroll();
customCursor();
autoReveal();

const heroVideo = document.querySelector('.hero video');
scrubVideo(heroVideo, '#hero', { start: 'top top', end: 'bottom top' });

// capitoli: dissolvenza in sequenza dentro la sezione pinnata
const chapters = gsap.utils.toArray('.chapter');
const tl = gsap.timeline({ scrollTrigger: { trigger: '.chapters', start: 'top top', end: 'bottom bottom', scrub: 1 } });
chapters.forEach((ch, i) => {
  if (i > 0) tl.from(ch, { autoAlpha: 0, y: 60, duration: 1 }, i * 2);
  if (i < chapters.length - 1) tl.to(ch, { autoAlpha: 0, y: -60, duration: 1 }, i * 2 + 1.4);
});

function buildScene() {
  const stage = createStage({ fov: 35, cameraPosition: [0, 0, 8] });
  const { scene, camera } = stage;
  scene.add(new THREE.HemisphereLight(0xffffff, 0x442211, 1.2));
  const key = new THREE.DirectionalLight(0xffffff, 2.2); key.position.set(3, 4, 5); scene.add(key);

  const obj = new THREE.Mesh(
    new THREE.TorusKnotGeometry(1, 0.32, 220, 32),
    new THREE.MeshPhysicalMaterial({ color: 0xc8102e, roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.1 })
  );
  scene.add(obj);
  const dust = particles({ count: isMobile ? 300 : 800, spread: [14, 10, 8], size: 0.035, color: 0xffffff, opacity: 0.6 });
  scene.add(dust);

  // stato 3D guidato dallo scroll (posizione/rotazione/scala per capitolo)
  obj.position.set(isMobile ? 0 : 2, -0.2, 0);
  gsap.timeline({ scrollTrigger: { trigger: '.chapters', start: 'top bottom', end: 'bottom top', scrub: 1.2 } })
    .to(obj.rotation, { x: Math.PI * 2, y: Math.PI, ease: 'none' }, 0)
    .to(obj.position, { x: isMobile ? 0 : -2, ease: 'sine.inOut' }, 0)
    .to(obj.scale, { x: 1.4, y: 1.4, z: 1.4, ease: 'sine.inOut' }, 0);
  gsap.to('#gl', { autoAlpha: 0, scrollTrigger: { trigger: '.product', start: 'top 80%', end: 'top 30%', scrub: true } });

  stage.onFrame((t, dt, p) => {
    obj.rotation.z = t * 0.2;
    dust.rotation.y = t * 0.02;
    camera.position.x = p.sx * 0.5;
    camera.position.y = p.sy * 0.3;
    camera.lookAt(0, 0, 0);
  });
}

if (webglAvailable()) buildScene(); else noWebGLFallback();
boot([mediaReady(heroVideo)]);
