export type Capabilities = { webgl: boolean; reducedMotion: boolean; mobile: boolean; touch: boolean; audio: boolean };

export function detectCapabilities(): Capabilities {
  if (typeof window === 'undefined') return { webgl: false, reducedMotion: false, mobile: false, touch: false, audio: false };
  let webgl = false;
  try {
    const c = document.createElement('canvas');
    webgl = !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    webgl = false;
  }
  const params = new URLSearchParams(window.location.search);
  if (params.has('nogl')) webgl = false;
  return {
    webgl,
    reducedMotion: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    mobile: window.matchMedia('(max-width: 719px)').matches,
    touch: window.matchMedia('(pointer: coarse)').matches,
    audio: typeof window.AudioContext !== 'undefined' || typeof (window as any).webkitAudioContext !== 'undefined',
  };
}
