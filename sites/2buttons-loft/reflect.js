// Riflessi del pavimento: la scena si disegna una seconda volta, specchiata sul piano y = planeY, in un
// render target a mezza risoluzione con mipmap. Il materiale delle piastrelle legge quel riflesso in
// proiezione e lo sfoca leggendo un livello di mipmap più alto: lucido ma morbido, come la resina.
import * as THREE from 'three';

export function createReflector(renderer, { planeY = 0, scale = 0.5, clipBias = 0.003 } = {}) {
  const size = new THREE.Vector2();
  renderer.getDrawingBufferSize(size);
  const rt = new THREE.WebGLRenderTarget(Math.round(size.x * scale), Math.round(size.y * scale), {
    type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter,
  });
  const vcam = new THREE.PerspectiveCamera();
  const normal = new THREE.Vector3(0, 1, 0);
  const planeP = new THREE.Vector3(0, planeY, 0);
  const plane = new THREE.Plane(), clipPlane = new THREE.Vector4(), q = new THREE.Vector4();
  const view = new THREE.Vector3(), target = new THREE.Vector3(), lookAt = new THREE.Vector3(), camPos = new THREE.Vector3();
  const rot = new THREE.Matrix4();
  const texMat = new THREE.Matrix4();
  const bias = new THREE.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);
  const uniforms = { tRefl: { value: rt.texture }, uReflMat: { value: texMat }, uReflStrength: { value: 0.55 }, uReflBlur: { value: 2.2 } };

  // il materiale delle piastrelle riceve il riflesso (solo sulla faccia superiore)
  function patch(material, { strength = 0.55, blur = 2.2 } = {}) {
    uniforms.uReflStrength.value = strength; uniforms.uReflBlur.value = blur;
    material.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, uniforms);
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', '#include <common>\nuniform mat4 uReflMat; varying vec4 vReflUv; varying float vUp;')
        .replace('#include <project_vertex>', `#include <project_vertex>
          vec4 rwp = vec4(transformed, 1.0);
          #ifdef USE_INSTANCING
            rwp = instanceMatrix * rwp;
          #endif
          rwp = modelMatrix * rwp;
          vReflUv = uReflMat * rwp;
          vec3 rn = objectNormal;
          #ifdef USE_INSTANCING
            rn = mat3(instanceMatrix) * rn;
          #endif
          vUp = normalize(mat3(modelMatrix) * rn).y;`);
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', '#include <common>\nuniform sampler2D tRefl; uniform float uReflStrength; uniform float uReflBlur; varying vec4 vReflUv; varying float vUp;')
        .replace('#include <opaque_fragment>', `
          {
            vec2 ruv = vReflUv.xy / vReflUv.w;
            float up = smoothstep(0.9, 0.999, vUp);
            vec3 refl = textureLod(tRefl, ruv, uReflBlur).rgb;
            float ndv = clamp(dot(normalize(vViewPosition), normal), 0.0, 1.0);
            // come la resina vera: quasi nessun riflesso guardando dall'alto, lucido di taglio
            float fres = 0.03 + 0.97 * pow(1.0 - ndv, 2.0);
            outgoingLight += refl * uReflStrength * up * fres;
          }
          #include <opaque_fragment>`);
    };
    material.customProgramCacheKey = () => 'loft-reflector';
    material.needsUpdate = true;
  }

  // da chiamare prima del render principale
  function update(scene, camera, hide = []) {
    renderer.getDrawingBufferSize(size);
    const w = Math.round(size.x * scale), h = Math.round(size.y * scale);
    if (rt.width !== w || rt.height !== h) rt.setSize(w, h);

    camPos.setFromMatrixPosition(camera.matrixWorld);
    view.subVectors(planeP, camPos);
    if (view.dot(normal) > 0) return; // camera sotto il pavimento
    view.reflect(normal).negate().add(planeP);
    rot.extractRotation(camera.matrixWorld);
    lookAt.set(0, 0, -1).applyMatrix4(rot).add(camPos);
    target.subVectors(planeP, lookAt).reflect(normal).negate().add(planeP);
    vcam.position.copy(view);
    vcam.up.set(0, 1, 0).applyMatrix4(rot).reflect(normal);
    vcam.lookAt(target);
    vcam.far = camera.far; vcam.near = camera.near;
    vcam.updateMatrixWorld();
    vcam.projectionMatrix.copy(camera.projectionMatrix);
    // piano di taglio obliquo: niente di ciò che sta sotto il pavimento finisce nel riflesso
    plane.setFromNormalAndCoplanarPoint(normal, planeP).applyMatrix4(vcam.matrixWorldInverse);
    clipPlane.set(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant);
    const pm = vcam.projectionMatrix.elements;
    q.x = (Math.sign(clipPlane.x) + pm[8]) / pm[0];
    q.y = (Math.sign(clipPlane.y) + pm[9]) / pm[5];
    q.z = -1.0;
    q.w = (1.0 + pm[10]) / pm[14];
    clipPlane.multiplyScalar(2.0 / clipPlane.dot(q));
    pm[2] = clipPlane.x; pm[6] = clipPlane.y; pm[10] = clipPlane.z + 1.0 - clipBias; pm[14] = clipPlane.w;
    vcam.projectionMatrixInverse.copy(vcam.projectionMatrix).invert();
    texMat.copy(bias).multiply(vcam.projectionMatrix).multiply(vcam.matrixWorldInverse);

    const vis = hide.map((o) => o.visible);
    hide.forEach((o) => { o.visible = false; });
    const prevRT = renderer.getRenderTarget(), prevXR = renderer.xr.enabled, prevShadow = renderer.shadowMap.autoUpdate;
    renderer.xr.enabled = false; renderer.shadowMap.autoUpdate = false;
    renderer.setRenderTarget(rt);
    renderer.state.buffers.depth.setMask(true);
    if (renderer.autoClear === false) renderer.clear();
    renderer.render(scene, vcam);
    renderer.setRenderTarget(prevRT);
    renderer.xr.enabled = prevXR; renderer.shadowMap.autoUpdate = prevShadow;
    hide.forEach((o, i) => { o.visible = vis[i]; });
  }

  return { patch, update, uniforms, target: rt };
}
