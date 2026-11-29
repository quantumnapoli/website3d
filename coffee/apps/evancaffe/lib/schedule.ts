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

// le sezioni con content-visibility cambiano altezza quando vengono renderizzate: ricalcola i trigger (debounce)
if (typeof window !== 'undefined' && 'ResizeObserver' in window) {
  let h = 0;
  let t = 0;
  const ro = new ResizeObserver(() => {
    const nh = document.documentElement.scrollHeight;
    if (Math.abs(nh - h) < 2) return;
    h = nh;
    window.clearTimeout(t);
    t = window.setTimeout(() => ScrollTrigger.refresh(), 200);
  });
  const start = () => ro.observe(document.body);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true });
  else start();
}
