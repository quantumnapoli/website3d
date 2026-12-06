/**
 * Tiny app bus shared by the loader, the experience and the shell.
 * - loading tasks: anything that must be ready before the curtain opens registers a promise;
 * - `entered`: the visitor crossed the gate (with or without sound) — intros may start.
 */
type Fn = (payload?: unknown) => void;

type Task = { label: string; done: boolean };

class Bus {
  entered = false;
  tasks: Task[] = [];
  private listeners = new Map<string, Set<Fn>>();

  on(evt: string, fn: Fn) {
    if (!this.listeners.has(evt)) this.listeners.set(evt, new Set());
    this.listeners.get(evt)!.add(fn);
    return () => { this.listeners.get(evt)?.delete(fn); };
  }

  emit(evt: string, payload?: unknown) {
    this.listeners.get(evt)?.forEach((f) => f(payload));
  }

  /** Register something the loader must wait for. Never rejects the loader: a failed task counts as done. */
  task(label: string, p: Promise<unknown>) {
    const t: Task = { label, done: false };
    this.tasks.push(t);
    this.emit('task', t);
    const end = () => { t.done = true; this.emit('task', t); };
    p.then(end, end);
    return p;
  }

  get progress() {
    if (!this.tasks.length) return 0;
    return this.tasks.filter((t) => t.done).length / this.tasks.length;
  }

  enter() {
    if (this.entered) return;
    this.entered = true;
    this.emit('entered');
  }
}

export const bus: Bus = typeof window !== 'undefined' ? ((window as any).__goBus ??= new Bus()) : new Bus();
