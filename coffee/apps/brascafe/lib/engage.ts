// Coreografie sotto la piega: si costruiscono alla prima interazione (scroll, tocco, tastiera)
// o subito se la pagina si apre già scrollata / con un'ancora. Ogni sezione viene preparata in un
// task separato, nell'ordine del DOM (così i pin precedenti sono già al loro posto), per non
// bloccare il main thread all'avvio con decine di ScrollTrigger.
type Job = { run: () => (() => void) | void; cleanup?: (() => void) | void; cancelled: boolean };

const queue: Job[] = [];
let engaged = false;
let draining = false;
let listening = false;
const EVENTS = ['scroll', 'wheel', 'touchstart', 'keydown', 'pointerdown'] as const;

function drain() {
  if (draining) return;
  draining = true;
  const step = () => {
    const job = queue.shift();
    if (!job) { draining = false; window.dispatchEvent(new Event('lab:built')); return; }
    if (!job.cancelled) job.cleanup = job.run();
    setTimeout(step, 0);
  };
  step();
}

function engage() {
  if (engaged) return;
  engaged = true;
  EVENTS.forEach((e) => window.removeEventListener(e, engage));
  drain();
}

export function whenEngaged(run: () => (() => void) | void): () => void {
  const job: Job = { run, cancelled: false };
  queue.push(job);
  if (engaged) drain();
  else if (!listening) {
    listening = true;
    if (window.scrollY > 10 || location.hash) setTimeout(engage, 0);
    else EVENTS.forEach((e) => window.addEventListener(e, engage, { passive: true }));
  }
  return () => {
    job.cancelled = true;
    const i = queue.indexOf(job);
    if (i >= 0) queue.splice(i, 1);
    if (typeof job.cleanup === 'function') job.cleanup();
  };
}
