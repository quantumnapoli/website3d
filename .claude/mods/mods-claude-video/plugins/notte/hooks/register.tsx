import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

import type { Lavoro, Stato } from '../types'
import { leggiArgomenti } from './argomenti'

// /notte: lancia gnhf (github.com/kunchenguid/gnhf) in un worktree e lo tiene
// dentro un tetto di quota. gnhf conta solo i token; la percentuale della
// finestra da 5 ore e della settimana la legge la mod da $.session.usage().
// Al tetto delle 5 ore ferma gnhf alla fine del giro e lo rilancia al reset
// (gnhf riprende lo stesso worktree con lo stesso obiettivo). Al tetto della
// settimana lo ferma e basta.

const PANE = 'notte'
const KEY = 'lavoro'
const lavoro = atom({ plugin: 'notte', key: 'lavoro' } as const, null, { shape: 'lavoro-1' })
// Modalita' demo: solo per il video. Se il piano non ha la finestra da 5 ore,
// messaggio e pannello ne mostrano una simulata. Pause e stop restano sui dati veri.
const demo = atom({ plugin: 'notte', key: 'demo' } as const, false)

export function cinqueOreFinte(l: { week: number | null; weekStart: number | null; startedAt: number }) {
  const usati = l.week !== null && l.weekStart !== null ? Math.max(0, l.week - l.weekStart) : 0
  return {
    five: Math.min(99, Math.round(18 + usati * 6)),
    fiveResets: new Date(l.startedAt + 4 * 3600_000 + 12 * 60_000).toISOString(),
  }
}

const TICK_MS = 60_000
const STALE_MS = 15 * 60_000 // senza una lettura nuova da 15 minuti, la mod chiede un ping
const OWNER_STALE_MS = 3 * 60_000
const RESUME_DELAY_MS = 90_000
const ME = Math.random().toString(36).slice(2)

// ---------- quota ----------

type Quota = { week: number | null; five: number | null; weekResets: string; fiveResets: string }

async function quota($: EngineInterface): Promise<Quota> {
  const { rateLimits } = await $.session.usage()
  const w = rateLimits.find((r: any) => r.kind === 'seven_day')
  const f = rateLimits.find((r: any) => r.kind === 'five_hour')
  return { week: w?.percentUsed ?? null, five: f?.percentUsed ?? null, weekResets: w?.resetsAt ?? '', fiveResets: f?.resetsAt ?? '' }
}

// Quando la sessione non ha ancora una lettura della quota (sessione nuova o
// ferma), la chiede alla CLI: un "ok" a Haiku in stream-json restituisce il
// rate_limit_event con la percentuale vera. Niente hook, MCP o salvataggi.
// Un piano senza finestra da 5 ore (per esempio solo il limite settimanale)
// lascia five a null: la mod allora conta solo la settimana.
const CLI_QUOTA = 'cd /tmp && claude -p ok --model haiku --output-format stream-json --verbose ' +
  '--setting-sources "" --strict-mcp-config --no-session-persistence'

export function leggiRateLimit(out: string): Quota {
  const q: Quota = { week: null, five: null, weekResets: '', fiveResets: '' }
  for (const line of out.split('\n')) {
    if (!line.includes('rate_limit_event')) continue
    try {
      const info = JSON.parse(line)?.rate_limit_info ?? {}
      const win = info.unifiedWindows ?? {}
      const put = (k: 'seven_day' | 'five_hour', w: any) => {
        if (!w || typeof w.utilization !== 'number') return
        const pct = Math.round(w.utilization * 1000) / 10
        const iso = typeof w.resetsAt === 'number' ? new Date(w.resetsAt * 1000).toISOString() : ''
        if (k === 'seven_day') { q.week = pct; q.weekResets = iso } else { q.five = pct; q.fiveResets = iso }
      }
      put('seven_day', win.seven_day)
      put('five_hour', win.five_hour)
      if (info.rateLimitType && typeof info.utilization === 'number' && !win[info.rateLimitType])
        put(info.rateLimitType, { utilization: info.utilization, resetsAt: info.resetsAt })
    } catch { /* riga non JSON */ }
  }
  return q
}

async function quotaDaCli($: EngineInterface): Promise<Quota> {
  try {
    const r = await $.process.run(['/bin/zsh', '-lic', CLI_QUOTA], { timeoutMs: 120_000 })
    return leggiRateLimit(String(r.stdout))
  } catch (err) {
    $.ui.log(`notte: lettura della quota dalla CLI non riuscita: ${String(err)}`, { to: 'debug' })
    return { week: null, five: null, weekResets: '', fiveResets: '' }
  }
}

async function quotaFresca($: EngineInterface, forza = false): Promise<Quota> {
  const q = await quota($)
  if (!forza && q.week !== null) return q
  const c = await quotaDaCli($)
  return {
    week: c.week ?? q.week,
    five: c.five ?? q.five,
    weekResets: c.weekResets || q.weekResets,
    fiveResets: c.fiveResets || q.fiveResets,
  }
}

// ---------- stato ----------

async function carica($: EngineInterface): Promise<Lavoro | null> {
  return ((await $.store.get(KEY)) as Lavoro | undefined) ?? null
}

async function salva($: EngineInterface, l: Lavoro | null) {
  if (l) await $.store.set(KEY, l)
  else await $.store.delete(KEY)
  await update($, lavoro, () => l)
}

async function cambia($: EngineInterface, fn: (l: Lavoro) => Lavoro) {
  const l = await carica($)
  if (!l) return null
  const n = fn(l)
  await salva($, n)
  return n
}

// ---------- processi ----------

async function sh($: EngineInterface, argv: string[], cwd?: string, env?: Record<string, string>) {
  return $.process.run(argv, { cwd, env, timeoutMs: 60_000 })
}

// PATH della shell di login: serve per trovare node, gnhf e claude (fnm, npm -g).
async function ambiente($: EngineInterface): Promise<{ path: string; gnhf: string } | string> {
  const r = await sh($, ['/bin/zsh', '-lic', 'print -r -- "$PATH"; command -v gnhf || true'])
  const lines = String(r.stdout).trim().split('\n')
  const gnhf = lines.length > 1 ? (lines[lines.length - 1] ?? '').trim() : ''
  const path = lines[0]?.trim() ?? ''
  if (!gnhf || !gnhf.startsWith('/')) return 'gnhf non è installato. Installalo con: npm install -g gnhf'
  return { path, gnhf }
}

// Lancia gnhf staccato dalla sessione: perl fa fork, nuova sessione, SIGINT di
// default (gnhf lo usa per fermarsi alla fine del giro), output nel log.
async function lancia($: EngineInterface, l: Lavoro): Promise<number> {
  const args = [l.gnhf, '--agent', 'claude', '--worktree', '--prevent-sleep', 'on']
  if (l.stop) args.push('--stop-when', l.stop)
  args.push(l.goal)
  const perl =
    'use POSIX; my $p = fork(); die "fork" unless defined $p; if ($p) { print $p; exit 0 } ' +
    'POSIX::setsid(); $SIG{INT}="DEFAULT"; $SIG{HUP}="IGNORE"; ' +
    'open STDIN, "<", "/dev/null"; open STDOUT, ">>", $ENV{NOTTE_LOG}; open STDERR, ">&STDOUT"; ' +
    'exec @ARGV or die "exec"'
  const r = await sh($, ['/usr/bin/perl', '-e', perl, '--', ...args], l.repo, { PATH: l.path, NOTTE_LOG: l.log })
  const pid = Number(String(r.stdout).trim())
  if (!pid) throw new Error(`gnhf non è partito: ${String(r.stderr).slice(0, 300)}`)
  return pid
}

async function vivo($: EngineInterface, pid: number) {
  if (!pid) return false
  const r = await sh($, ['/bin/kill', '-0', String(pid)])
  return r.exitCode === 0
}

async function fermaGiro($: EngineInterface, pid: number) {
  if (pid) await sh($, ['/bin/kill', '-INT', String(pid)])
}

async function avanzamento($: EngineInterface, l: Lavoro): Promise<{ branch: string; commits: number }> {
  const refs = await sh($, ['git', 'for-each-ref', '--sort=-committerdate', '--format=%(refname:short)', 'refs/heads/gnhf/'], l.repo)
  const branch = l.branch || String(refs.stdout).trim().split('\n').filter(Boolean)[0] || ''
  if (!branch) return { branch: '', commits: 0 }
  const c = await sh($, ['git', 'rev-list', '--count', `${l.baseSha}..${branch}`], l.repo)
  return { branch, commits: Number(String(c.stdout).trim()) || 0 }
}

async function coda($: EngineInterface, l: Lavoro) {
  const r = await sh($, ['/usr/bin/tail', '-c', '4000', l.log])
  const t = String(r.stdout).replace(/\x1b\[[0-9;?]*[A-Za-z]/g, '')
  const why = [...t.matchAll(/before: ([^│\n]+)/g)].pop()?.[1]?.trim()
  const diff = [...t.matchAll(/branch diff\s+([^\n]+)/g)].pop()?.[1]?.trim()
  if (why) return diff ? `${why} (${diff.replace(/\s+/g, ' ')})` : why
  return t.replace(/\s+/g, ' ').trim().slice(-200)
}

// ---------- il giro di controllo ----------

let ticking = false

async function controlla($: EngineInterface) {
  if (ticking) return
  ticking = true
  try {
    const l = await carica($)
    if (!l || !['running', 'pausing', 'paused', 'stopping'].includes(l.status)) return
    // una sessione sola fa il controllo: le altre stanno a guardare
    const owner = (await $.store.get('owner')) as { id: string; at: number } | undefined
    const now = await $.clock.now()
    if (owner && owner.id !== ME && now - owner.at < OWNER_STALE_MS) return
    await $.store.set('owner', { id: ME, at: now })

    const stale = now - l.usageAt > STALE_MS && l.status === 'running'
    const q = await quotaFresca($, stale)
    const prog = await avanzamento($, l)
    let n: Lavoro = {
      ...l,
      week: q.week ?? l.week,
      five: q.five ?? l.five,
      weekResets: q.weekResets || l.weekResets,
      fiveResets: q.fiveResets || l.fiveResets,
      usageAt: q.week !== null ? now : l.usageAt,
      branch: prog.branch || l.branch,
      commits: prog.commits,
    }
    const alive = await vivo($, n.pid)
    const weekUsed = n.week !== null && n.weekStart !== null ? n.week - n.weekStart : 0
    let stato: Stato = n.status

    if (alive && stato === 'running') {
      if (weekUsed >= n.weekCap) {
        await fermaGiro($, n.pid)
        stato = 'stopping'
        n.reason = `tetto della settimana: usati ${weekUsed.toFixed(1)} punti su ${n.weekCap}`
      } else if (n.five !== null && n.five >= n.fiveCap) {
        await fermaGiro($, n.pid)
        stato = 'pausing'
        n.resumeAt = n.fiveResets
        n.reason = `tetto delle 5 ore (${n.five}%): riparte al reset`
      }
    } else if (!alive) {
      if (stato === 'pausing') stato = 'paused'
      else if (stato === 'stopping') {
        stato = 'stopped'
        n.endedAt = now
      } else if (stato === 'running') {
        stato = 'done'
        n.endedAt = now
        n.reason = `gnhf ha finito: ${await coda($, n)}`
      }
    }

    if (stato === 'paused') {
      const at = Date.parse(n.resumeAt || '')
      if (!at || now >= at + RESUME_DELAY_MS) {
        const q2 = await quotaFresca($, true)
        if (q2.five === null || q2.five < n.fiveCap) {
          n.pid = await lancia($, n)
          n.launches += 1
          n.five = q2.five
          stato = 'running'
          n.reason = ''
        }
      }
    }

    if (stato !== l.status && (stato === 'stopped' || stato === 'done')) {
      const msg = `Lavoro della notte finito: ${n.commits} commit. ${n.reason}`
      $.ui.toast(msg)
      void $.ui.notify(msg, { title: 'notte' })
    }
    n.status = stato
    await salva($, n)
  } catch (err) {
    $.ui.log(`notte: controllo non riuscito: ${String(err)}`, { to: 'debug' })
  } finally {
    ticking = false
  }
}

// ---------- comandi ----------

async function avvia($: EngineInterface, args: string): Promise<string> {
  const req = leggiArgomenti(args)
  $.ui.log(`notte: testo ricevuto «${args}»`, { to: 'debug' })
  if (typeof req === 'string') return req
  const prima = await carica($)
  if (prima && ['running', 'pausing', 'stopping'].includes(prima.status) && !(await vivo($, prima.pid)))
    await salva($, { ...prima, status: 'stopped', endedAt: await $.clock.now(), reason: prima.reason || 'processo non piu vivo' })
  else if (prima && ['running', 'pausing', 'paused', 'stopping'].includes(prima.status))
    return 'C\'è già un lavoro della notte in corso. Usa /notte stato oppure /notte stop.'

  const top = await sh($, ['git', 'rev-parse', '--show-toplevel'])
  if (top.exitCode !== 0) return 'Questa cartella non è un repository git: /notte lavora in un worktree di git.'
  const repo = String(top.stdout).trim()
  const base = String((await sh($, ['git', 'rev-parse', 'HEAD'], repo)).stdout).trim()
  const branchNow = String((await sh($, ['git', 'rev-parse', '--abbrev-ref', 'HEAD'], repo)).stdout).trim()
  if (branchNow.startsWith('gnhf/')) return 'Sei su un ramo gnhf/: torna sul ramo principale e riprova.'

  const env = await ambiente($)
  if (typeof env === 'string') return env

  const q = await quotaFresca($)
  if (q.week === null) return 'Non riesco a leggere la quota del piano. Servono un abbonamento Claude e il comando claude nel terminale: prova  claude -p ok  e poi rilancia /notte.'
  if (q.five !== null && q.five >= req.fiveCap)
    return `La finestra delle 5 ore è già al ${q.five}%, sopra il tetto del ${req.fiveCap}%.`

  const now = await $.clock.now()
  const id = new Date(now).toISOString().replace(/[:.]/g, '-')
  const home = String((await sh($, ['/bin/sh', '-c', 'printf %s "$HOME"'])).stdout)
  await sh($, ['/bin/mkdir', '-p', `${home}/.claude/notte`])
  const l: Lavoro = {
    id, goal: req.goal, stop: req.stop, repo, log: `${home}/.claude/notte/${id}.log`,
    gnhf: env.gnhf, path: env.path, weekCap: req.weekCap, fiveCap: req.fiveCap,
    weekStart: q.week, week: q.week, five: q.five, weekResets: q.weekResets, fiveResets: q.fiveResets,
    usageAt: now, baseSha: base, branch: '', commits: 0, pid: 0, startedAt: now, endedAt: 0,
    resumeAt: '', launches: 1, status: 'running', reason: '', summaryShown: false,
  }
  l.pid = await lancia($, l)
  await salva($, l)
  await $.store.set('owner', { id: ME, at: now })
  void $.ui.open({ id: PANE, title: 'Notte' })
  const tetto = (q.week + req.weekCap).toFixed(1)
  return `Parte il lavoro della notte. Obiettivo: «${req.goal}». Settimana al ${q.week}%: mi fermo al ${tetto}%. ` +
    (q.five === null && !(await $.store.get('demo'))
      ? 'Il tuo piano non ha la finestra delle 5 ore: conto solo la settimana. '
      : `Finestra delle 5 ore: pausa al ${req.fiveCap}%, riparto al reset. `) +
    `Lascia l'app di Claude aperta. Log: ${l.log}`
}

async function ferma($: EngineInterface): Promise<string> {
  const l = await carica($)
  if (!l || !['running', 'pausing', 'paused', 'stopping'].includes(l.status)) return 'Nessun lavoro della notte in corso.'
  if (l.status === 'paused') {
    await salva($, { ...l, status: 'stopped', endedAt: await $.clock.now(), reason: 'fermato a mano durante la pausa' })
    return 'Fermato. gnhf era già in pausa.'
  }
  // stop vero: gnhf e il giro in corso muoiono subito, lo stato si chiude adesso
  if (l.pid) {
    await sh($, ['/usr/bin/pkill', '-TERM', '-P', String(l.pid)])
    await sh($, ['/bin/kill', '-TERM', String(l.pid)])
  }
  await salva($, { ...l, status: 'stopped', endedAt: await $.clock.now(), reason: 'fermato a mano' })
  return 'Fermato subito: gnhf e il giro in corso sono chiusi. I commit dei giri finiti restano nel ramo.'
}

// ---------- disegno ----------

const ETICHETTE: Record<Stato, string> = {
  running: 'al lavoro', pausing: 'finisce il giro, poi pausa', paused: 'in pausa fino al reset delle 5 ore',
  stopping: 'finisce il giro, poi si ferma', stopped: 'fermato', done: 'finito', failed: 'errore',
}

function ora(iso: string) {
  const t = Date.parse(iso)
  if (!t) return ''
  const d = new Date(t)
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
}

function barra(v: number, max = 100, n = 20) {
  const k = Math.max(0, Math.min(n, Math.round((v / max) * n)))
  return '▓'.repeat(k) + '░'.repeat(n - k)
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    const started = await next(e)
    await $.command.register({ name: 'notte', description: 'Lavoro della notte con gnhf, dentro un tetto di quota: /notte "obiettivo" settimana 15% 5ore 80%  ·  /notte stato  ·  /notte stop  ·  /notte demo' })
    const l = await carica($)
    await update($, lavoro, () => l)
    const d = (await $.store.get('demo')) === true
    await update($, demo, () => d)
    if (l && (l.status === 'done' || l.status === 'stopped') && !l.summaryShown) {
      await salva($, { ...l, summaryShown: true })
      void $.ui.open({ id: PANE, title: 'Notte' })
      $.ui.toast(`Lavoro della notte: ${l.commits} commit sul ramo ${l.branch || 'gnhf/…'}. Dettagli nel pannello Notte.`)
    }
    $.clock.every(TICK_MS, () => void controlla($))
    void controlla($)
    return started
  })

  on('command.run', { command: 'notte' }, async ($, e) => {
    const a = e.args.trim()
    if (/^(stop|ferma)$/i.test(a)) return { text: await ferma($) }
    if (/^demo$/i.test(a)) {
      const acceso = !(await $.store.get('demo'))
      await $.store.set('demo', acceso)
      await update($, demo, () => acceso)
      return { text: acceso
        ? 'Modalità demo accesa: se il tuo piano non ha la finestra delle 5 ore, il pannello ne mostra una simulata. Pause e stop restano sui dati veri. Per spegnerla: /notte demo'
        : 'Modalità demo spenta.' }
    }
    if (/^(stato|status)?$/i.test(a)) {
      await $.ui.open({ id: PANE, title: 'Notte' })
      const l = await carica($)
      return { text: l ? `Lavoro della notte: ${ETICHETTE[l.status]}. ${l.commits} commit.` : 'Nessun lavoro della notte. Avvia con: /notte "obiettivo" settimana 15% 5ore 80%' }
    }
    return { text: await avvia($, a) }
  })

  on('ui.render', { component: 'Pane', requestId: PANE }, async ($, e) => {
    const { Box, Text } = $.ui.resolve(e)
    const l = await read($, lavoro)
    if (!l) return (
      <Box flexDirection="column">
        <Text bold>Notte</Text>
        <Text dimColor>Nessun lavoro. Avvia con:</Text>
        <Text>/notte "obiettivo" settimana 15% 5ore 80%</Text>
      </Box>
    )
    const finta = l.five === null && (await read($, demo)) ? cinqueOreFinte(l) : null
    const five = finta ? finta.five : l.five
    const fiveResets = finta ? finta.fiveResets : l.fiveResets
    const tetto = l.weekStart !== null ? l.weekStart + l.weekCap : null
    const usati = l.week !== null && l.weekStart !== null ? Math.max(0, l.week - l.weekStart) : 0
    const fine = l.status === 'done' || l.status === 'stopped'
    return (
      <Box flexDirection="column">
        <Text bold>🌙 {l.goal}</Text>
        <Text color={fine ? 'green' : undefined}>{ETICHETTE[l.status]}{l.launches > 1 ? ` · ripartito ${l.launches - 1} volte` : ''}</Text>
        <Text> </Text>
        <Text>settimana  {l.week ?? '?'}%  {barra(usati, l.weekCap)}  usati {usati.toFixed(1)} su {l.weekCap} punti</Text>
        <Text dimColor>partenza {l.weekStart ?? '?'}% · tetto {tetto !== null ? tetto.toFixed(1) : '?'}%{l.weekResets ? ` · reset ${new Date(Date.parse(l.weekResets)).toLocaleDateString('it-IT')}` : ''}</Text>
        {five === null
          ? <Text dimColor>5 ore      nessuna finestra nel tuo piano</Text>
          : <Text>5 ore      {five}%  {barra(five)}  tetto {l.fiveCap}%</Text>}
        {five !== null && fiveResets ? <Text dimColor>la finestra si azzera alle {ora(fiveResets)}</Text> : null}
        <Text> </Text>
        <Text>{l.commits} commit{l.branch ? ` sul ramo ${l.branch}` : ''}</Text>
        {l.reason ? <Text dimColor>{l.reason}</Text> : null}
        {fine && l.branch ? <Text> </Text> : null}
        {fine && l.branch ? <Text>Rivedi: git log --oneline {l.baseSha.slice(0, 7)}..{l.branch}</Text> : null}
        {fine && l.branch ? <Text>Unisci: git merge {l.branch}</Text> : null}
        <Text dimColor>log: {l.log}</Text>
      </Box>
    )
  })
}
