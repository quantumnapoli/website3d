// Spezza l'inizializzazione delle animazioni in task separati (una sezione per macrotask, in ordine
// di pagina) per non creare un unico long task dopo l'idratazione.
import { ScrollTrigger } from '@lab/kit/motion';

type Job = { order: number; run: () => void; cancelled: boolean };
const queue: Job[] = [];
let pumping = false;

function pump() {
  const job = queue.shift();
  if (!job) {
    pumping = false;
    // se la pagina ha già finito di caricare, ricalcola una volta (altrimenti lo fa ScrollTrigger al load)
    if (document.readyState === 'complete') requestAnimationFrame(() => ScrollTrigger.refresh());
    return;
  }
  if (!job.cancelled) job.run();
  setTimeout(pump, 0);
}

export function defer(order: number, run: () => void): () => void {
  const job: Job = { order, run, cancelled: false };
  queue.push(job);
  queue.sort((a, b) => a.order - b.order);
  if (!pumping) {
    pumping = true;
    setTimeout(pump, 0);
  }
  return () => { job.cancelled = true; };
}
