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
    next();
  };
  // ogni sezione nel tempo libero del main thread: il tocco o lo scroll che ha avviato la costruzione
  // arriva al paint senza attese (INP), le sezioni seguono una per frame inattivo
  const next = () => ('requestIdleCallback' in window ? window.requestIdleCallback(step, { timeout: 250 }) : setTimeout(step, 16));
  next();
}

function engage() {
  if (engaged) return;
  engaged = true;
  EVENTS.forEach((e) => window.removeEventListener(e, engage));
  // mai dentro l'handler dell'input: si parte dopo il paint successivo
  requestAnimationFrame(() => setTimeout(drain, 0));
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
