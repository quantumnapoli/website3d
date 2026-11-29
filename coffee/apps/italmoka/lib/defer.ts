// Coda di setup: ogni sezione prepara GSAP/ScrollTrigger in un task separato, in ordine di DOM,
// così l'idratazione non diventa un unico long task (TBT/INP) e i pin restano calcolati in sequenza.
type Job = { run: () => void; cancelled: boolean };
const queue: Job[] = [];
let busy = false;

function pump() {
  if (busy) return;
  busy = true;
  const step = () => {
    const job = queue.shift();
    if (!job) { busy = false; return; }
    if (!job.cancelled) job.run();
    setTimeout(step, 0);
  };
  setTimeout(step, 0);
}

export function deferSetup(fn: () => (() => void) | void): () => void {
  let cleanup: (() => void) | void;
  const job: Job = { cancelled: false, run: () => { cleanup = fn(); } };
  queue.push(job);
  pump();
  return () => { job.cancelled = true; if (cleanup) cleanup(); };
}
