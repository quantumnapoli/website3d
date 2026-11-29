// Inizializzazione differita e ordinata delle regie GSAP sotto la piega.
// Le sezioni si idratano separatamente (Suspense) e ognuna crea i propri ScrollTrigger in un task a sé:
// niente long task unico. L'ordine è garantito dall'alto verso il basso (i pin a monte devono esistere
// quando nascono i trigger a valle): un task parte solo quando sono partiti tutti quelli prima di lui.
const ORDER = [1, 2, 3, 4, 5, 6, 9];
type Task = { order: number; run: () => void; cancelled: boolean };
const tasks: Task[] = [];
let cursor = 0;
let scheduled = false;

function step() {
  scheduled = false;
  while (cursor < ORDER.length) {
    const live = tasks.find((t) => t.order === ORDER[cursor] && !t.cancelled);
    if (!live) return; // si attende la registrazione della sezione successiva
    tasks.splice(tasks.indexOf(live), 1);
    cursor++;
    live.run();
    if (cursor < ORDER.length) { schedule(); return; } // un task per macrotask
  }
}
function schedule() {
  if (scheduled) return;
  scheduled = true;
  setTimeout(step, 0);
}

export function defer(order: number, run: () => void): () => void {
  const t: Task = { order, run, cancelled: false };
  tasks.push(t);
  schedule();
  return () => { t.cancelled = true; };
}
