// Esegue le regie GSAP una alla volta, ciascuna in un task separato, nell'ordine del DOM:
// evita un unico "long task" all'idratazione (TBT) e crea i pin dall'alto verso il basso
// (così ogni ScrollTrigger vede già gli spazi dei pin precedenti, senza refresh globale).
type Job = { fn: () => void; dead: boolean };
const q: Job[] = [];
let running = false;

const tick = () => {
  const job = q.shift();
  if (job && !job.dead) job.fn();
  if (q.length) setTimeout(tick, 0);
  else running = false;
};

export function enqueue(fn: () => void): () => void {
  const job: Job = { fn, dead: false };
  q.push(job);
  if (!running) { running = true; setTimeout(tick, 0); }
  return () => { job.dead = true; };
}
